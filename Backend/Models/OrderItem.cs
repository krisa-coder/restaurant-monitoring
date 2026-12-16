namespace Backend.Models;

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int? DishId { get; set; }  // теперь nullable
    public int Quantity { get; set; }

    public Order Order { get; set; } = null!;
    public Dish? Dish { get; set; }
}