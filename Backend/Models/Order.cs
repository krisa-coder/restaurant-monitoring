namespace Backend.Models;

public class Order
{
    public int Id { get; set; }
    public DateTime Date { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "Created";

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
}