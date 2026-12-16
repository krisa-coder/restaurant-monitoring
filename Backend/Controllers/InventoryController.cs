using Backend.Data;
using Backend.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InventoryController : ControllerBase
{
    private readonly AppDbContext _db;
    private const int ExpiringSoonThresholdDays = 3;

    public InventoryController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/inventory/summary
    [HttpGet("summary")]
    public async Task<ActionResult<List<StockSummaryDto>>> GetSummary()
    {
        var today = DateTime.UtcNow.Date;

        var activeBatches = await _db.Batches
            .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today)
            .Include(b => b.Product)
            .ToListAsync();

        var summary = activeBatches
            .GroupBy(b => new { b.ProductId, b.Product.Name })
            .Select(g =>
            {
                var earliest = g.Min(b => b.ExpirationDate);
                var daysLeft = (int)(earliest.Date - today).TotalDays;
                return new StockSummaryDto
                {
                    ProductId = g.Key.ProductId,
                    ProductName = g.Key.Name,
                    TotalQuantity = g.Sum(b => b.Quantity),
                    EarliestExpiration = earliest,
                    DaysToExpiration = daysLeft,
                    IsExpiringSoon = daysLeft <= ExpiringSoonThresholdDays,
                    IsExpired = daysLeft < 0
                };
            })
            .OrderBy(s => s.DaysToExpiration)
            .ToList();

        return summary;
    }

    // GET /api/inventory/batches
    [HttpGet("batches")]
    public async Task<ActionResult<List<BatchDetailDto>>> GetBatches(
        [FromQuery] int? productId = null)
    {
        var today = DateTime.UtcNow.Date;

        var query = _db.Batches
            .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today)
            .Include(b => b.Product)
            .AsQueryable();

        if (productId.HasValue)
            query = query.Where(b => b.ProductId == productId.Value);

        var batches = await query
            .OrderBy(b => b.ExpirationDate)
            .ToListAsync();

        return batches.Select(b =>
        {
            var daysLeft = (int)(b.ExpirationDate.Date - today).TotalDays;
            var status = daysLeft == 0 ? "EXPIRING"
                       : daysLeft <= ExpiringSoonThresholdDays ? "EXPIRING"
                       : "OK";

            return new BatchDetailDto
            {
                BatchId = b.Id,
                ProductId = b.ProductId,
                ProductName = b.Product.Name,
                Quantity = b.Quantity,
                ExpirationDate = b.ExpirationDate,
                DaysLeft = daysLeft,
                Status = status
            };
        }).ToList();
    }

    // GET /api/inventory/expiring
    [HttpGet("expiring")]
    public async Task<ActionResult<List<BatchDetailDto>>> GetExpiring()
    {
        var today = DateTime.UtcNow.Date;
        var threshold = today.AddDays(ExpiringSoonThresholdDays);

        var batches = await _db.Batches
            .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today && b.ExpirationDate.Date <= threshold)
            .Include(b => b.Product)
            .OrderBy(b => b.ExpirationDate)
            .ToListAsync();

        return batches.Select(b => new BatchDetailDto
        {
            BatchId = b.Id,
            ProductId = b.ProductId,
            ProductName = b.Product.Name,
            Quantity = b.Quantity,
            ExpirationDate = b.ExpirationDate,
            DaysLeft = (int)(b.ExpirationDate.Date - today).TotalDays,
            Status = b.ExpirationDate.Date == today ? "EXPIRING" : "EXPIRING"
        }).ToList();
    }

    // GET /api/inventory/suggestions
    [HttpGet("suggestions")]
    public async Task<ActionResult<List<object>>> GetSuggestions()
    {
        var today = DateTime.UtcNow.Date;

        var usedProducts = await _db.DishIngredients
            .Include(di => di.Product)
            .Select(di => new { di.ProductId, di.Product.Name, di.RequiredQuantity })
            .ToListAsync();

        var grouped = usedProducts
            .GroupBy(x => new { x.ProductId, x.Name })
            .Select(g => new { g.Key.ProductId, g.Key.Name, MaxNeed = g.Max(x => x.RequiredQuantity) });

        var stock = await _db.Batches
            .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today)
            .GroupBy(b => b.ProductId)
            .ToDictionaryAsync(g => g.Key, g => g.Sum(b => b.Quantity));

        var suggestions = new List<object>();
        foreach (var item in grouped)
        {
            var have = stock.GetValueOrDefault(item.ProductId, 0);
            if (have < item.MaxNeed)
            {
                suggestions.Add(new
                {
                    ProductId = item.ProductId,
                    ProductName = item.Name,
                    CurrentStock = have,
                    MinimumNeeded = item.MaxNeed,
                    RecommendedOrder = item.MaxNeed * 2,
                    Reason = have == 0
                        ? "Продукт полностью отсутствует на складе"
                        : "Остатка не хватает даже для одной порции блюда"
                });
            }
        }
        return suggestions;
    }
}