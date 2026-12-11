using System.ComponentModel.DataAnnotations;

namespace LautKitaRentalAdminLTE.Models;

public sealed class SalesTransaction
{
    /// <summary>Tarif PPN 2,5% yang diterapkan pada setiap transaksi.</summary>
    public const decimal PpnRate = 0.025m;

    public int Id { get; set; }

    public string TransactionCode { get; set; } = string.Empty;

    /// <summary>Pelanggan terdaftar (null untuk transaksi walk-in / tanpa akun).</summary>
    public int? CustomerId { get; set; }

    [Required, StringLength(120)]
    public string CustomerName { get; set; } = string.Empty;

    [Required, StringLength(60)]
    public string Category { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int ToolId { get; set; }

    [Required, StringLength(120)]
    public string ToolName { get; set; } = string.Empty;

    [Range(0.01, 1_000_000)]
    public decimal UnitPrice { get; set; }

    [Range(1, 100_000)]
    public int Quantity { get; set; }

    // Nilai berikut dihitung otomatis oleh server (bukan dari input client).
    public decimal Subtotal { get; private set; }
    public decimal PpnAmount { get; private set; }
    public decimal GrandTotal { get; private set; }

    public DateTime TransactionDate { get; set; } = DateTime.UtcNow;

    public void RecalculateTotals()
    {
        Subtotal = Math.Round(UnitPrice * Quantity, 2, MidpointRounding.AwayFromZero);
        PpnAmount = Math.Round(Subtotal * PpnRate, 2, MidpointRounding.AwayFromZero);
        GrandTotal = Subtotal + PpnAmount;
    }
}
