namespace Backend.Models;

public class Dish
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;

    public ICollection<DishIngredient> Ingredients { get; set; } = new List<DishIngredient>();
}