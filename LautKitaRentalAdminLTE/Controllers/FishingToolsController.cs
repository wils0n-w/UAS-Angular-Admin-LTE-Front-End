using LautKitaRentalAdminLTE.Models;
using Microsoft.AspNetCore.Mvc;

namespace LautKitaRentalAdminLTE.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class FishingToolsController : ControllerBase
{
    private static readonly object SyncRoot = new();
    private static readonly List<FishingTool> Tools = SeedProducts();

    /// <summary>
    /// Data awal (sample) master data: minimal 10 produk untuk setiap kategori.
    /// Produk dengan stok 0 dibuat nonaktif agar sesuai aturan katalog customer.
    /// </summary>
    private static List<FishingTool> SeedProducts() =>
    [
        // Fishing Rod
        new() { Id = 1, Name = "Carbon Pro Spinning Rod", Category = "Fishing Rod", Price = 129.99m, Stock = 18, Supplier = "Ocean Gear Supply" },
        new() { Id = 5, Name = "Graphite Baitcast Rod 7ft", Category = "Fishing Rod", Price = 89.00m, Stock = 12, Supplier = "Blue Fin Traders" },
        new() { Id = 6, Name = "Telescopic Travel Rod 2.1m", Category = "Fishing Rod", Price = 64.50m, Stock = 20, Supplier = "Harbor Outfitters" },
        new() { Id = 7, Name = "Fiberglass Kids Rod", Category = "Fishing Rod", Price = 39.95m, Stock = 25, Supplier = "Ocean Gear Supply" },
        new() { Id = 8, Name = "Heavy Surf Casting Rod", Category = "Fishing Rod", Price = 210.00m, Stock = 6, Supplier = "Deep Sea Imports" },
        new() { Id = 9, Name = "Ultralight Trout Rod", Category = "Fishing Rod", Price = 149.50m, Stock = 9, Supplier = "Mountain Lake Supply" },
        new() { Id = 10, Name = "Fly Fishing Rod 5wt", Category = "Fishing Rod", Price = 175.00m, Stock = 4, Supplier = "Blue Fin Traders" },
        new() { Id = 11, Name = "Jigging Rod Pro", Category = "Fishing Rod", Price = 118.75m, Stock = 14, Supplier = "Deep Sea Imports" },
        new() { Id = 12, Name = "Bass Casting Rod Medium", Category = "Fishing Rod", Price = 77.25m, Stock = 16, Supplier = "Harbor Outfitters" },
        new() { Id = 13, Name = "Trolling Rod 6ft", Category = "Fishing Rod", Price = 142.00m, Stock = 0, Supplier = "Deep Sea Imports", IsActive = false },

        // Fishing Reel
        new() { Id = 2, Name = "Saltwater 4000 Reel", Category = "Fishing Reel", Price = 89.50m, Stock = 24, Supplier = "Blue Fin Traders" },
        new() { Id = 14, Name = "Spinning Reel 2000 Series", Category = "Fishing Reel", Price = 45.00m, Stock = 30, Supplier = "Ocean Gear Supply" },
        new() { Id = 15, Name = "Baitcast Reel Pro 7.1:1", Category = "Fishing Reel", Price = 134.00m, Stock = 11, Supplier = "Deep Sea Imports" },
        new() { Id = 16, Name = "Ultralight Spinning Reel", Category = "Fishing Reel", Price = 58.90m, Stock = 19, Supplier = "Mountain Lake Supply" },
        new() { Id = 17, Name = "Fly Reel Aluminum 5/6wt", Category = "Fishing Reel", Price = 72.00m, Stock = 8, Supplier = "Blue Fin Traders" },
        new() { Id = 18, Name = "Trolling Reel Lever Drag", Category = "Fishing Reel", Price = 166.75m, Stock = 5, Supplier = "Deep Sea Imports" },
        new() { Id = 19, Name = "Kids Spincast Reel", Category = "Fishing Reel", Price = 22.50m, Stock = 35, Supplier = "Harbor Outfitters" },
        new() { Id = 20, Name = "Surf Reel 6000 Size", Category = "Fishing Reel", Price = 98.00m, Stock = 13, Supplier = "Ocean Gear Supply" },
        new() { Id = 21, Name = "Electric Reel Compact", Category = "Fishing Reel", Price = 285.00m, Stock = 3, Supplier = "Deep Sea Imports" },
        new() { Id = 22, Name = "Jigging Reel Speed 5.3:1", Category = "Fishing Reel", Price = 61.40m, Stock = 0, Supplier = "Harbor Outfitters", IsActive = false },

        // Fishing Line
        new() { Id = 4, Name = "Braided Line 150m", Category = "Fishing Line", Price = 22.00m, Stock = 0, Supplier = "Ocean Gear Supply", IsActive = false },
        new() { Id = 23, Name = "Monofilament Line 0.30mm 300m", Category = "Fishing Line", Price = 9.50m, Stock = 40, Supplier = "Harbor Outfitters" },
        new() { Id = 24, Name = "Fluorocarbon Leader 20lb", Category = "Fishing Line", Price = 15.75m, Stock = 28, Supplier = "Blue Fin Traders" },
        new() { Id = 25, Name = "Braided PE Line 0.8 300m", Category = "Fishing Line", Price = 34.00m, Stock = 17, Supplier = "Deep Sea Imports" },
        new() { Id = 26, Name = "Wire Leader Steel 30cm", Category = "Fishing Line", Price = 6.25m, Stock = 50, Supplier = "Ocean Gear Supply" },
        new() { Id = 27, Name = "Monofilament Line 0.50mm 500m", Category = "Fishing Line", Price = 14.80m, Stock = 22, Supplier = "Mountain Lake Supply" },
        new() { Id = 28, Name = "Fluorocarbon Line 0.45mm 200m", Category = "Fishing Line", Price = 26.90m, Stock = 9, Supplier = "Blue Fin Traders" },
        new() { Id = 29, Name = "Braided Line Super Strong 500m", Category = "Fishing Line", Price = 41.00m, Stock = 6, Supplier = "Deep Sea Imports" },
        new() { Id = 30, Name = "Hollow Core Wire 20m", Category = "Fishing Line", Price = 12.40m, Stock = 15, Supplier = "Harbor Outfitters" },
        new() { Id = 31, Name = "Shock Leader 0.6mm 30m", Category = "Fishing Line", Price = 8.90m, Stock = 31, Supplier = "Mountain Lake Supply" },

        // Accessories
        new() { Id = 3, Name = "Tackle Box Explorer 360", Category = "Accessories", Price = 54.75m, Stock = 7, Supplier = "Harbor Outfitters" },
        new() { Id = 32, Name = "Tackle Bag Waterproof", Category = "Accessories", Price = 38.00m, Stock = 21, Supplier = "Harbor Outfitters" },
        new() { Id = 33, Name = "Lure Set Soft Plastic 24 pcs", Category = "Accessories", Price = 19.99m, Stock = 45, Supplier = "Ocean Gear Supply" },
        new() { Id = 34, Name = "Hook Assortment Kit", Category = "Accessories", Price = 12.50m, Stock = 60, Supplier = "Deep Sea Imports" },
        new() { Id = 35, Name = "Fishing Pliers Stainless", Category = "Accessories", Price = 16.80m, Stock = 27, Supplier = "Ocean Gear Supply" },
        new() { Id = 36, Name = "Headlamp Fishing LED", Category = "Accessories", Price = 29.90m, Stock = 14, Supplier = "Mountain Lake Supply" },
        new() { Id = 37, Name = "Bait Cooler Insulated 10L", Category = "Accessories", Price = 49.00m, Stock = 8, Supplier = "Harbor Outfitters" },
        new() { Id = 38, Name = "Rod Holder Stand", Category = "Accessories", Price = 34.50m, Stock = 12, Supplier = "Blue Fin Traders" },
        new() { Id = 39, Name = "Fish Scale Digital 50kg", Category = "Accessories", Price = 18.25m, Stock = 0, Supplier = "Deep Sea Imports", IsActive = false },
        new() { Id = 40, Name = "Sinker Weight Set", Category = "Accessories", Price = 9.75m, Stock = 55, Supplier = "Mountain Lake Supply" },

        // Safety Gear
        new() { Id = 41, Name = "Life Jacket Adult", Category = "Safety Gear", Price = 45.00m, Stock = 20, Supplier = "Ocean Gear Supply" },
        new() { Id = 42, Name = "Life Jacket Kids", Category = "Safety Gear", Price = 38.50m, Stock = 12, Supplier = "Ocean Gear Supply" },
        new() { Id = 43, Name = "Fishing Gloves Anti-Slip", Category = "Safety Gear", Price = 14.90m, Stock = 30, Supplier = "Harbor Outfitters" },
        new() { Id = 44, Name = "Sun Hat UV Protection", Category = "Safety Gear", Price = 17.25m, Stock = 26, Supplier = "Blue Fin Traders" },
        new() { Id = 45, Name = "Sunglasses Polarized", Category = "Safety Gear", Price = 39.00m, Stock = 18, Supplier = "Blue Fin Traders" },
        new() { Id = 46, Name = "First Aid Kit Marine", Category = "Safety Gear", Price = 27.80m, Stock = 10, Supplier = "Deep Sea Imports" },
        new() { Id = 47, Name = "Waterproof Phone Case", Category = "Safety Gear", Price = 16.50m, Stock = 33, Supplier = "Mountain Lake Supply" },
        new() { Id = 48, Name = "Rain Jacket Waterproof", Category = "Safety Gear", Price = 52.00m, Stock = 9, Supplier = "Harbor Outfitters" },
        new() { Id = 49, Name = "Emergency Whistle & Strobe", Category = "Safety Gear", Price = 7.99m, Stock = 0, Supplier = "Ocean Gear Supply", IsActive = false },
        new() { Id = 50, Name = "Sunscreen SPF50 Water Resistant", Category = "Safety Gear", Price = 11.40m, Stock = 40, Supplier = "Mountain Lake Supply" }
    ];

    [HttpGet]
    public ActionResult<IEnumerable<FishingTool>> GetAll()
    {
        lock (SyncRoot)
        {
            return Ok(Tools.OrderBy(tool => tool.Name).ToList());
        }
    }

    [HttpGet("{id:int}")]
    public ActionResult<FishingTool> GetById(int id)
    {
        lock (SyncRoot)
        {
            var tool = Tools.FirstOrDefault(item => item.Id == id);
            return tool is null ? NotFound() : Ok(tool);
        }
    }

    [HttpPost]
    public ActionResult<FishingTool> Create(FishingTool tool)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        lock (SyncRoot)
        {
            tool.Id = Tools.Count == 0 ? 1 : Tools.Max(item => item.Id) + 1;
            tool.UpdatedAt = DateTime.UtcNow;
            Tools.Add(tool);
            return CreatedAtAction(nameof(GetById), new { id = tool.Id }, tool);
        }
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, FishingTool request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        lock (SyncRoot)
        {
            var tool = Tools.FirstOrDefault(item => item.Id == id);
            if (tool is null)
            {
                return NotFound();
            }

            tool.Name = request.Name;
            tool.Category = request.Category;
            tool.Price = request.Price;
            tool.Stock = request.Stock;
            tool.Supplier = request.Supplier;
            tool.IsActive = request.IsActive;
            tool.UpdatedAt = DateTime.UtcNow;
            return NoContent();
        }
    }

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int id)
    {
        lock (SyncRoot)
        {
            var tool = Tools.FirstOrDefault(item => item.Id == id);
            if (tool is null)
            {
                return NotFound();
            }

            Tools.Remove(tool);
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
            var deleted = Tools.RemoveAll(tool => ids.Contains(tool.Id));
            return Ok(new { deleted });
        }
    }
}
