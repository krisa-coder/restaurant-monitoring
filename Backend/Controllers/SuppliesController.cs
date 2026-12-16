using Backend.Data;
using Backend.DTOs;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SuppliesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ILogger<SuppliesController> _logger;

    public SuppliesController(AppDbContext db, ILogger<SuppliesController> logger)
    {
        _db = db;
        _logger = logger;
    }

    // GET /api/supplies — ВСЕ поставки (полная история)
    [HttpGet]
    public async Task<ActionResult<List<SupplyResponse>>> GetSupplies()
    {
        var supplies = await _db.Supplies
            .Include(s => s.Batches)
                .ThenInclude(b => b.Product)
            .OrderByDescending(s => s.Date)
            .ToListAsync();

        return supplies.Select(s => new SupplyResponse
        {
            Id = s.Id,
            SupplyNumber = s.SupplyNumber,
            Date = s.Date,
            Batches = s.Batches.Select(b => new BatchResponse
            {
                Id = b.Id,
                ProductId = b.ProductId,
                ProductName = b.Product.Name,
                Quantity = b.Quantity,
                ExpirationDate = b.ExpirationDate,
                DaysLeft = (int)(b.ExpirationDate.Date - DateTime.UtcNow.Date).TotalDays
            }).ToList()
        }).ToList();
    }

    // GET /api/supplies/{id} — ВСЕ партии одной поставки
    [HttpGet("{id}")]
    public async Task<ActionResult<SupplyResponse>> GetSupply(int id)
    {
        var supply = await _db.Supplies
            .Include(s => s.Batches)
                .ThenInclude(b => b.Product)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (supply == null)
            return NotFound();

        return new SupplyResponse
        {
            Id = supply.Id,
            SupplyNumber = supply.SupplyNumber,
            Date = supply.Date,
            Batches = supply.Batches.Select(b => new BatchResponse
            {
                Id = b.Id,
                ProductId = b.ProductId,
                ProductName = b.Product.Name,
                Quantity = b.Quantity,
                ExpirationDate = b.ExpirationDate,
                DaysLeft = (int)(b.ExpirationDate.Date - DateTime.UtcNow.Date).TotalDays
            }).ToList()
        };
    }

    // GET /api/supplies/active — ТОЛЬКО АКТУАЛЬНЫЕ поставки
    [HttpGet("active")]
    public async Task<ActionResult<List<SupplyResponse>>> GetActiveSupplies()
    {
        var today = DateTime.UtcNow.Date;

        var supplies = await _db.Supplies
            .Include(s => s.Batches)
                .ThenInclude(b => b.Product)
            .OrderByDescending(s => s.Date)
            .ToListAsync();

        return supplies.Select(s => new SupplyResponse
        {
            Id = s.Id,
            SupplyNumber = s.SupplyNumber,
            Date = s.Date,
            Batches = s.Batches
                .Where(b => b.Quantity > 0 && b.ExpirationDate.Date >= today)
                .Select(b => new BatchResponse
                {
                    Id = b.Id,
                    ProductId = b.ProductId,
                    ProductName = b.Product.Name,
                    Quantity = b.Quantity,
                    ExpirationDate = b.ExpirationDate,
                    DaysLeft = (int)(b.ExpirationDate.Date - today).TotalDays
                }).ToList()
        }).ToList();
    }

    // GET /api/supplies/history — полная история всех партий со статусами
    [HttpGet("history")]
    public async Task<ActionResult<List<object>>> GetHistory()
    {
        var today = DateTime.UtcNow.Date;

        var supplies = await _db.Supplies
            .Include(s => s.Batches)
                .ThenInclude(b => b.Product)
            .OrderByDescending(s => s.Date)
            .ToListAsync();

        return supplies.Select(s => (object)new
        {
            s.Id,
            s.SupplyNumber,
            s.Date,
            Batches = s.Batches.Select(b => new
            {
                b.Id,
                b.ProductId,
                ProductName = b.Product.Name,
                b.Quantity,
                b.ExpirationDate,
                DaysLeft = (int)(b.ExpirationDate.Date - today).TotalDays,
                Status = b.Quantity == 0 ? "EMPTY"
                       : b.ExpirationDate.Date < today ? "EXPIRED"
                       : "ACTIVE"
            }).ToList()
        }).ToList();
    }

    // POST /api/supplies — создать новую поставку
    [HttpPost]
    public async Task<ActionResult<SupplyResponse>> CreateSupply(CreateSupplyRequest request)
    {
        if (request.Items == null || request.Items.Count == 0)
            return BadRequest("Поставка должна содержать хотя бы один продукт.");

        if (string.IsNullOrWhiteSpace(request.SupplyNumber))
            return BadRequest("Укажите номер поставки.");

        var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p);

        var missing = productIds.Except(products.Keys).ToList();
        if (missing.Count > 0)
            return BadRequest($"Продукты с ID {string.Join(", ", missing)} не найдены.");

        var supplyDate = request.Date ?? DateTime.UtcNow;
        var supply = new Supply
        {
            SupplyNumber = request.SupplyNumber,
            Date = supplyDate
        };

        _db.Supplies.Add(supply);
        await _db.SaveChangesAsync();

        var batches = new List<Batch>();
        foreach (var item in request.Items)
        {
            batches.Add(new Batch
            {
                SupplyId = supply.Id,
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                ExpirationDate = supplyDate.AddDays(item.ShelfLifeDays)
            });
        }

        _db.Batches.AddRange(batches);
        await _db.SaveChangesAsync();

        _logger.LogInformation("Создана поставка {Number} с {Count} партиями",
            supply.SupplyNumber, batches.Count);

        return CreatedAtAction(nameof(GetSupply), new { id = supply.Id }, new SupplyResponse
        {
            Id = supply.Id,
            SupplyNumber = supply.SupplyNumber,
            Date = supply.Date,
            Batches = batches.Select(b => new BatchResponse
            {
                Id = b.Id,
                ProductId = b.ProductId,
                ProductName = products[b.ProductId].Name,
                Quantity = b.Quantity,
                ExpirationDate = b.ExpirationDate,
                DaysLeft = (int)(b.ExpirationDate.Date - DateTime.UtcNow.Date).TotalDays
            }).ToList()
        });
    }

    // DELETE /api/supplies/{id} — удалить поставку
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var supply = await _db.Supplies
            .Include(s => s.Batches)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (supply == null)
            return NotFound();

        var batchCount = supply.Batches.Count;
        var totalUnits = supply.Batches.Sum(b => b.Quantity);

        _db.Batches.RemoveRange(supply.Batches);
        _db.Supplies.Remove(supply);
        await _db.SaveChangesAsync();

        _logger.LogInformation("Удалена поставка {Number}: {Batches} партий, {Units} единиц",
            supply.SupplyNumber, batchCount, totalUnits);

        return NoContent();
    }
}