using System.ComponentModel.DataAnnotations;

namespace LautKitaRentalAdminLTE.Models;

public sealed class BulkDeleteRequest
{
    [Required, MinLength(1)]
    public List<int> Ids { get; set; } = [];
}
