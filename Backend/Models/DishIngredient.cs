namespace Backend.Models;

public class DishIngredient
{
    public int DishId { get; set; }
    public int ProductId { get; set; }
    public int RequiredQuantity { get; set; }

    public Dish Dish { get; set; } = null!;
    public Product Product { get; set; } = null!;
}