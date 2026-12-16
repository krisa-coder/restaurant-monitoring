using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

public class CreateProductRequest
{
    public string Name { get; set; } = string.Empty;
}

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<Product>>> GetAll()
        => await _db.Products.ToListAsync();

    [HttpPost]
    public async Task<ActionResult<Product>> Create(CreateProductRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Укажите название продукта.");

        var product = new Product { Name = request.Name.Trim() };
        _db.Products.Add(product);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { id = product.Id }, product);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null) return NotFound();

        var hasBatches = await _db.Batches.AnyAsync(b => b.ProductId == id);
        if (hasBatches)
            return BadRequest("Нельзя удалить продукт с существующими партиями.");

        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}