using Backend.Data;
using Backend.DTOs;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ILogger<OrdersController> _logger;

    public OrdersController(AppDbContext db, ILogger<OrdersController> logger)
    {
        _db = db;
        _logger = logger;
    }

    [HttpGet]
    public async Task<ActionResult<List<OrderResponse>>> GetAll()
    {
        var orders = await _db.Orders
            .Include(o => o.Items).ThenInclude(i => i.Dish)
            .OrderByDescending(o => o.Date)
            .ToListAsync();

        return orders.Select(o => new OrderResponse
        {
            Id = o.Id,
            Date = o.Date,
            Status = o.Status,
            Items = o.Items.Select(i => new OrderItemResponse
            {
                DishId = i.DishId ?? 0,
                DishName = i.Dish?.Name ?? "Блюдо удалено",
                Quantity = i.Quantity
            }).ToList()
        }).ToList();
    }

    [HttpPost]
    public async Task<ActionResult<OrderResponse>> Create(CreateOrderRequest request)
    {
        if (request.Items == null || request.Items.Count == 0)
            return BadRequest("Заказ пуст.");
        if (request.Items.Any(i => i.Quantity <= 0))
            return BadRequest("Количество блюд должно быть больше нуля.");

        var dishIds = request.Items.Select(i => i.DishId).Distinct().ToList();
        var dishes = await _db.Dishes
            .Include(d => d.Ingredients).ThenInclude(di => di.Product)
            .Where(d => dishIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id, d => d);

        var notFound = dishIds.Except(dishes.Keys).ToList();
        if (notFound.Count > 0)
            return BadRequest($"Блюда не найдены: {string.Join(", ", notFound)}");

        // Защита: блюдо без состава нельзя заказать
        var emptyDish = dishes.Values.FirstOrDefault(d => d.Ingredients.Count == 0);
        if (emptyDish != null)
            return BadRequest($"Блюдо '{emptyDish.Name}' не имеет ингредиентов в составе и не может быть заказано.");

        var requirements = new Dictionary<int, int>();
        foreach (var item in request.Items)
        {
            var dish = dishes[item.DishId];
            foreach (var ing in dish.Ingredients)
            {
                var need = ing.RequiredQuantity * item.Quantity;
                requirements.TryGetValue(ing.ProductId, out var current);
                requirements[ing.ProductId] = current + need;
            }
        }

        using var transaction = await _db.Database.BeginTransactionAsync();
        try
        {
            var today = DateTime.UtcNow.Date;
            var shortages = new List<ShortageDto>();

            foreach (var (productId, required) in requirements)
            {
                var batches = await _db.Batches
                    .Where(b => b.ProductId == productId && b.Quantity > 0 && b.ExpirationDate.Date >= today)
                    .OrderBy(b => b.ExpirationDate)
                    .ToListAsync();

                var available = batches.Sum(b => b.Quantity);
                if (available < required)
                {
                    var productName = await _db.Products
                        .Where(p => p.Id == productId)
                        .Select(p => p.Name)
                        .FirstOrDefaultAsync();

                    shortages.Add(new ShortageDto
                    {
                        ProductId = productId,
                        ProductName = productName ?? "?",
                        Required = required,
                        Available = available,
                        Missing = required - available
                    });
                    continue;
                }

                var remaining = required;
                foreach (var batch in batches)
                {
                    if (remaining <= 0) break;
                    var take = Math.Min(batch.Quantity, remaining);
                    batch.Quantity -= take;
                    remaining -= take;
                }
            }

            if (shortages.Count > 0)
            {
                await transaction.RollbackAsync();
                return BadRequest(new OrderRejectedResponse
                {
                    Error = "Недостаточно ингредиентов для оформления заказа",
                    Shortages = shortages
                });
            }

            var order = new Order { Date = DateTime.UtcNow, Status = "Created" };
            _db.Orders.Add(order);
            await _db.SaveChangesAsync();

            foreach (var item in request.Items)
            {
                _db.OrderItems.Add(new OrderItem
                {
                    OrderId = order.Id,
                    DishId = item.DishId,
                    Quantity = item.Quantity
                });
            }
            await _db.SaveChangesAsync();
            await transaction.CommitAsync();

            _logger.LogInformation("Заказ #{Id} оформлен, списано продуктов: {Count}",
                order.Id, requirements.Count);

            return CreatedAtAction(nameof(GetAll), new { id = order.Id }, new OrderResponse
            {
                Id = order.Id,
                Date = order.Date,
                Status = order.Status,
                Items = request.Items.Select(i => new OrderItemResponse
                {
                    DishId = i.DishId,
                    DishName = dishes[i.DishId].Name,
                    Quantity = i.Quantity
                }).ToList()
            });
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();
            _logger.LogError(ex, "Ошибка при оформлении заказа");
            return StatusCode(500, "Внутренняя ошибка сервера");
        }
    }
}