namespace Backend.DTOs;

public class OrderItemDto
{
    public int DishId { get; set; }
    public int Quantity { get; set; }
}

public class CreateOrderRequest
{
    public List<OrderItemDto> Items { get; set; } = new();
}

public class OrderItemResponse
{
    public int DishId { get; set; }
    public string DishName { get; set; } = string.Empty;
    public int Quantity { get; set; }
}

public class OrderResponse
{
    public int Id { get; set; }
    public DateTime Date { get; set; }
    public string Status { get; set; } = string.Empty;
    public List<OrderItemResponse> Items { get; set; } = new();
}

public class ShortageDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Required { get; set; }
    public int Available { get; set; }
    public int Missing { get; set; }
}

public class OrderRejectedResponse
{
    public string Error { get; set; } = "Недостаточно ингредиентов";
    public List<ShortageDto> Shortages { get; set; } = new();
}

public class MissingIngredientDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Required { get; set; }
    public int Available { get; set; }
}

public class StopListDishDto
{
    public int DishId { get; set; }
    public string DishName { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty; // ← ДОБАВЛЕНО
    public List<MissingIngredientDto> MissingIngredients { get; set; } = new();
}