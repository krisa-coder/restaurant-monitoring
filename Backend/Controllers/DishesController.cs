using Backend.Data;
using Backend.DTOs;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

public class DishIngredientDto
{
    public int ProductId { get; set; }
    public int RequiredQuantity { get; set; }
}

public class CreateDishRequest
{
    public string Name { get; set; } = string.Empty;
    public List<DishIngredientDto> Ingredients { get; set; } = new();
}

[ApiController]
[Route("api/[controller]")]
public class DishesController : ControllerBase
{
    private readonly AppDbContext _db;
    public DishesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<object>>> GetAll()
    {
        var dishes = await _db.Dishes
            .Include(d => d.Ingredients).ThenInclude(di => di.Product)
            .ToListAsync();

        return dishes.Select(d => (object)new
        {
            d.Id,
            d.Name,
            Ingredients = d.Ingredients.Select(di => new
            {
                di.ProductId,
                ProductName = di.Product.Name,
                di.RequiredQuantity
            }).ToList()
        }).ToList();
    }

    [HttpPost]
    public async Task<ActionResult<object>> Create(CreateDishRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name))
            return BadRequest("Укажите название блюда.");
        if (req.Ingredients.Count == 0)
            return BadRequest("Блюдо должно иметь состав.");

        var productIds = req.Ingredients.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products.Where(p => productIds.Contains(p.Id)).ToListAsync();
        var missing = productIds.Except(products.Select(p => p.Id)).ToList();
        if (missing.Count > 0)
            return BadRequest($"Продукты не найдены: {string.Join(", ", missing)}");

        var dish = new Dish { Name = req.Name.Trim() };
        foreach (var ing in req.Ingredients)
        {
            dish.Ingredients.Add(new DishIngredient
            {
                ProductId = ing.ProductId,
                RequiredQuantity = ing.RequiredQuantity
            });
        }

        _db.Dishes.Add(dish);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = dish.Id }, new { dish.Id, dish.Name });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var dish = await _db.Dishes.FindAsync(id);
        if (dish == null) return NotFound();

        // Удаляем состав блюда
        var ingredients = await _db.DishIngredients.Where(di => di.DishId == id).ToListAsync();
        _db.DishIngredients.RemoveRange(ingredients);

        // Удаляем само блюдо.
        // Позиции заказов, где оно встречалось, НЕ удаляются —
        // благодаря DeleteBehavior.SetNull они останутся в истории
        // с пометкой "Блюдо удалено".
        _db.Dishes.Remove(dish);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("stop-list")]
    public async Task<ActionResult<List<StopListDishDto>>> GetStopList()
    {
        var today = DateTime.UtcNow.Date;

        var dishes = await _db.Dishes
            .Include(d => d.Ingredients).ThenInclude(di => di.Product)
            .ToListAsync();

        var stock = await _db.Batches
            .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today)
            .GroupBy(b => b.ProductId)
            .Select(g => new { ProductId = g.Key, Total = g.Sum(b => b.Quantity) })
            .ToDictionaryAsync(x => x.ProductId, x => x.Total);

        var result = new List<StopListDishDto>();
        foreach (var dish in dishes)
        {
            if (dish.Ingredients.Count == 0)
            {
                result.Add(new StopListDishDto
                {
                    DishId = dish.Id,
                    DishName = dish.Name,
                    Reason = "Блюдо не имеет ингредиентов в составе",
                    MissingIngredients = new List<MissingIngredientDto>()
                });
                continue;
            }

            var missing = new List<MissingIngredientDto>();
            foreach (var ing in dish.Ingredients)
            {
                var have = stock.GetValueOrDefault(ing.ProductId, 0);
                if (have < ing.RequiredQuantity)
                {
                    missing.Add(new MissingIngredientDto
                    {
                        ProductId = ing.ProductId,
                        ProductName = ing.Product.Name,
                        Required = ing.RequiredQuantity,
                        Available = have
                    });
                }
            }
            if (missing.Count > 0)
            {
                result.Add(new StopListDishDto
                {
                    DishId = dish.Id,
                    DishName = dish.Name,
                    Reason = "Недостаточно ингредиентов",
                    MissingIngredients = missing
                });
            }
        }
        return result;
    }

    [HttpGet("available")]
    public async Task<ActionResult<List<object>>> GetAvailable()
    {
        var stopList = await GetStopList() as ActionResult<List<StopListDishDto>>;
        var stoppedIds = (stopList.Value ?? new()).Select(s => s.DishId).ToHashSet();

        var dishes = await _db.Dishes.Include(d => d.Ingredients).ThenInclude(di => di.Product).ToListAsync();
        return dishes
            .Where(d => !stoppedIds.Contains(d.Id))
            .Select(d => (object)new { d.Id, d.Name, MaxServings = GetMaxServings(d) })
            .ToList();

        int GetMaxServings(Dish dish)
        {
            if (dish.Ingredients.Count == 0) return 0;
            var today = DateTime.UtcNow.Date;
            var stock = _db.Batches
                .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today)
                .GroupBy(b => b.ProductId)
                .ToDictionary(g => g.Key, g => g.Sum(b => b.Quantity));
            return dish.Ingredients.Min(i => stock.GetValueOrDefault(i.ProductId, 0) / i.RequiredQuantity);
        }
    }

    [HttpGet("hot-offers")]
    public async Task<ActionResult<List<HotOfferDto>>> GetHotOffers()
    {
        var today = DateTime.UtcNow.Date;

        var productEarliestExpiry = await _db.Batches
            .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today)
            .GroupBy(b => b.ProductId)
            .Select(g => new { ProductId = g.Key, MinExpiry = g.Min(b => b.ExpirationDate) })
            .ToDictionaryAsync(x => x.ProductId, x => x.MinExpiry);

        var dishes = await _db.Dishes
            .Include(d => d.Ingredients).ThenInclude(di => di.Product)
            .ToListAsync();

        var result = new List<HotOfferDto>();

        foreach (var dish in dishes)
        {
            if (dish.Ingredients.Count == 0) continue;

            int minDaysLeft = int.MaxValue;
            string criticalProduct = null;
            bool canCook = true;

            foreach (var ing in dish.Ingredients)
            {
                if (!productEarliestExpiry.TryGetValue(ing.ProductId, out var expiry))
                {
                    canCook = false;
                    break;
                }

                var daysLeft = (int)(expiry.Date - today).TotalDays;
                if (daysLeft < minDaysLeft)
                {
                    minDaysLeft = daysLeft;
                    criticalProduct = ing.Product.Name;
                }
            }

            if (canCook && minDaysLeft != int.MaxValue)
            {
                result.Add(new HotOfferDto
                {
                    DishId = dish.Id,
                    DishName = dish.Name,
                    DaysLeft = minDaysLeft,
                    Reason = $"Содержит '{criticalProduct}', срок годности которого истекает через {minDaysLeft} дн."
                });
            }
        }

        return result.OrderBy(x => x.DaysLeft).ToList();
    }
}