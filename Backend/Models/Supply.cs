namespace Backend.Models;

public class Supply
{
    public int Id { get; set; }
    public string SupplyNumber { get; set; } = string.Empty;
    public DateTime Date { get; set; } = DateTime.UtcNow;

    public ICollection<Batch> Batches { get; set; } = new List<Batch>();
}