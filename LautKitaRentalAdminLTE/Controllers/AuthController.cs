using LautKitaRentalAdminLTE.Models;
using Microsoft.AspNetCore.Mvc;

namespace LautKitaRentalAdminLTE.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController : ControllerBase
{
    // Akun sample untuk tugas. Password disimpan apa adanya hanya untuk keperluan demo.
    private static readonly List<UserAccount> Accounts =
    [
        new("admin", "admin123", "Will Kartika", "Administrator")
    ];

    [HttpPost("login")]
    public ActionResult<LoginResponse> Login(LoginRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var account = Accounts.FirstOrDefault(item =>
            item.Username.Equals(request.Username, StringComparison.OrdinalIgnoreCase)
            && item.Password == request.Password);

        if (account is null)
        {
            return Unauthorized(new { message = "Username atau password salah." });
        }

        var token = Guid.NewGuid().ToString("N");
        return Ok(new LoginResponse(token, account.Username, account.FullName, account.Role));
    }

    private sealed record UserAccount(string Username, string Password, string FullName, string Role);
}
