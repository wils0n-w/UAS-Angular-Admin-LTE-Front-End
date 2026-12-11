using System.ComponentModel.DataAnnotations;

namespace LautKitaRentalAdminLTE.Models;

public sealed class LoginRequest
{
    [Required, StringLength(60)]
    public string Username { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string Password { get; set; } = string.Empty;
}

public sealed record LoginResponse(string Token, string Username, string FullName, string Role);
