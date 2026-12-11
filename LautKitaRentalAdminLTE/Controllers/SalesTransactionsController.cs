using LautKitaRentalAdminLTE.Models;
using Microsoft.AspNetCore.Mvc;

namespace LautKitaRentalAdminLTE.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class SalesTransactionsController : ControllerBase
{
    private static readonly object SyncRoot = new();
    private static readonly List<SalesTransaction> Transactions = SeedData();

    [HttpGet]
    public ActionResult<IEnumerable<SalesTransaction>> GetAll()
    {
        lock (SyncRoot)
        {
            return Ok(Transactions.OrderByDescending(item => item.TransactionDate).ToList());
        }
    }

    [HttpGet("{id:int}")]
    public ActionResult<SalesTransaction> GetById(int id)
    {
        lock (SyncRoot)
        {
            var transaction = Transactions.FirstOrDefault(item => item.Id == id);
            return transaction is null ? NotFound() : Ok(transaction);
        }
    }

    [HttpPost]
    public ActionResult<SalesTransaction> Create(SalesTransaction request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        lock (SyncRoot)
        {
            var id = Transactions.Count == 0 ? 1 : Transactions.Max(item => item.Id) + 1;
            request.Id = id;
            request.TransactionCode = $"TRX-{id:0000}";
            request.TransactionDate = DateTime.UtcNow;
            request.RecalculateTotals();
            Transactions.Add(request);
            return CreatedAtAction(nameof(GetById), new { id }, request);
        }
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, SalesTransaction request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        lock (SyncRoot)
        {
            var transaction = Transactions.FirstOrDefault(item => item.Id == id);
            if (transaction is null)
            {
                return NotFound();
            }

            transaction.CustomerId = request.CustomerId;
            transaction.CustomerName = request.CustomerName;
            transaction.Category = request.Category;
            transaction.ToolId = request.ToolId;
            transaction.ToolName = request.ToolName;
            transaction.UnitPrice = request.UnitPrice;
            transaction.Quantity = request.Quantity;
            transaction.RecalculateTotals();
            return NoContent();
        }
    }

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int id)
    {
        lock (SyncRoot)
        {
            var transaction = Transactions.FirstOrDefault(item => item.Id == id);
            if (transaction is null)
            {
                return NotFound();
            }

            Transactions.Remove(transaction);
            return NoContent();
        }
    }

    [HttpPost("bulk-delete")]
    public IActionResult BulkDelete(BulkDeleteRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var ids = request.Ids.ToHashSet();
        lock (SyncRoot)
        {
            var deleted = Transactions.RemoveAll(item => ids.Contains(item.Id));
            return Ok(new { deleted });
        }
    }

    private static List<SalesTransaction> SeedData()
    {
        var samples = new List<SalesTransaction>
        {
            new() { Id = 1, CustomerId = 1, CustomerName = "Andi Rahman", Category = "Fishing Rod", ToolId = 1, ToolName = "Carbon Pro Spinning Rod", UnitPrice = 129.99m, Quantity = 2, TransactionDate = DateTime.UtcNow.AddDays(-3) },
            new() { Id = 2, CustomerId = 2, CustomerName = "Sari Putri", Category = "Fishing Reel", ToolId = 2, ToolName = "Saltwater 4000 Reel", UnitPrice = 89.50m, Quantity = 1, TransactionDate = DateTime.UtcNow.AddDays(-2) },
            new() { Id = 3, CustomerId = 3, CustomerName = "Budi Wijaya", Category = "Accessories", ToolId = 3, ToolName = "Tackle Box Explorer 360", UnitPrice = 54.75m, Quantity = 3, TransactionDate = DateTime.UtcNow.AddDays(-1) }
        };

        foreach (var sample in samples)
        {
            sample.TransactionCode = $"TRX-{sample.Id:0000}";
            sample.RecalculateTotals();
        }

        return samples;
    }
}
