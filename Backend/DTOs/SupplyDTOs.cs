namespace Backend.DTOs;

// Элемент поставки: какой продукт, сколько и на сколько дней хранения
public class SupplyItemDto
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public int ShelfLifeDays { get; set; } // срок хранения в днях
}

// Полный запрос на создание поставки
public class CreateSupplyRequest
{
    public string SupplyNumber { get; set; } = string.Empty;
    public DateTime? Date { get; set; } // если null — подставим текущую
    public List<SupplyItemDto> Items { get; set; } = new();
}

// Ответ: созданная поставка с партиями
public class SupplyResponse
{
    public int Id { get; set; }
    public string SupplyNumber { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public List<BatchResponse> Batches { get; set; } = new();
}

public class BatchResponse
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public DateTime ExpirationDate { get; set; }
    public int DaysLeft { get; set; } // сколько дней осталось
}