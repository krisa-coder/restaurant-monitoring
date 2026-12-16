namespace Backend.DTOs;

// Общая сводка остатков (по продукту, суммарно по всем партиям)
public class StockSummaryDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int TotalQuantity { get; set; }
    public DateTime EarliestExpiration { get; set; }
    public int DaysToExpiration { get; set; }
    public bool IsExpiringSoon { get; set; }
    public bool IsExpired { get; set; }
}

public class BatchDetailDto
{
    public int BatchId { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public DateTime ExpirationDate { get; set; }
    public int DaysLeft { get; set; }
    public string Status { get; set; } = string.Empty;
}
public class HotOfferDto
{
    public int DishId { get; set; }
    public string DishName { get; set; } = string.Empty;
    public int DaysLeft { get; set; }
    public string Reason { get; set; } = string.Empty;
}