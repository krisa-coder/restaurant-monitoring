namespace Backend.Models;

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;

    public ICollection<Batch> Batches { get; set; } = new List<Batch>();
    public ICollection<DishIngredient> Ingredients { get; set; } = new List<DishIngredient>();
}