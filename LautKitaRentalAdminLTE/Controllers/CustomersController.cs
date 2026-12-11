using LautKitaRentalAdminLTE.Models;
using Microsoft.AspNetCore.Mvc;

namespace LautKitaRentalAdminLTE.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class CustomersController : ControllerBase
{
    private static readonly object SyncRoot = new();
    private static readonly List<Customer> Customers = SeedData();

    [HttpGet]
    public ActionResult<IEnumerable<Customer>> GetAll()
    {
        lock (SyncRoot)
        {
            return Ok(Customers.OrderBy(item => item.Name).ToList());
        }
    }

    [HttpGet("{id:int}")]
    public ActionResult<Customer> GetById(int id)
    {
        lock (SyncRoot)
        {
            var customer = Customers.FirstOrDefault(item => item.Id == id);
            return customer is null ? NotFound() : Ok(customer);
        }
    }

    [HttpPost]
    public ActionResult<Customer> Create(Customer request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        lock (SyncRoot)
        {
            if (EmailTaken(request.Email, excludeId: null))
            {
                return Conflict(new { message = "Email sudah terdaftar." });
            }

            request.Id = Customers.Count == 0 ? 1 : Customers.Max(item => item.Id) + 1;
            request.JoinedAt = DateTime.UtcNow;
            Customers.Add(request);
            return CreatedAtAction(nameof(GetById), new { id = request.Id }, request);
        }
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, Customer request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        lock (SyncRoot)
        {
            var customer = Customers.FirstOrDefault(item => item.Id == id);
            if (customer is null)
            {
                return NotFound();
            }

            if (EmailTaken(request.Email, excludeId: id))
            {
                return Conflict(new { message = "Email sudah terdaftar." });
            }

            customer.Name = request.Name;
            customer.Email = request.Email;
            customer.Phone = request.Phone;
            return NoContent();
        }
    }

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int id)
    {
        lock (SyncRoot)
        {
            var customer = Customers.FirstOrDefault(item => item.Id == id);
            if (customer is null)
            {
                return NotFound();
            }

            Customers.Remove(customer);
            return NoContent();
        }
    }

    /// <summary>Masuk pelanggan dengan email (demo: tanpa password).</summary>
    [HttpPost("login")]
    public ActionResult<Customer> Login(CustomerLoginRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        lock (SyncRoot)
        {
            var customer = Customers.FirstOrDefault(item =>
                item.Email.Equals(request.Email, StringComparison.OrdinalIgnoreCase));
            return customer is null
                ? NotFound(new { message = "Email belum terdaftar. Silakan daftar terlebih dahulu." })
                : Ok(customer);
        }
    }

    private static bool EmailTaken(string email, int? excludeId) =>
        Customers.Any(item => item.Id != excludeId
            && item.Email.Equals(email, StringComparison.OrdinalIgnoreCase));

    private static List<Customer> SeedData() =>
    [
        new() { Id = 1, Name = "Andi Rahman", Email = "andi.rahman@example.com", Phone = "081200000001", JoinedAt = DateTime.UtcNow.AddMonths(-6) },
        new() { Id = 2, Name = "Sari Putri", Email = "sari.putri@example.com", Phone = "081200000002", JoinedAt = DateTime.UtcNow.AddMonths(-4) },
        new() { Id = 3, Name = "Budi Wijaya", Email = "budi.wijaya@example.com", Phone = "081200000003", JoinedAt = DateTime.UtcNow.AddMonths(-2) }
    ];
}
