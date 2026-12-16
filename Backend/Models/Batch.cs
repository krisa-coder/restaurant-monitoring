namespace Backend.Models;

public class Batch
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public int SupplyId { get; set; }

    public int Quantity { get; set; }
    public DateTime ExpirationDate { get; set; }

    public Product Product { get; set; } = null!;
    public Supply Supply { get; set; } = null!;
}