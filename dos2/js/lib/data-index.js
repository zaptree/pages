// Lookups built once from window.DATA (src/data/*.js) when the page loads.
// Exposes window.DataIndex for components.
(function () {
    const items = (window.DATA && window.DATA.items) || [];
    const recipes = (window.DATA && window.DATA.recipes) || [];

    const itemsById = new Map(items.map(item => [item.id, item]));
    const itemName = id => (itemsById.get(id) || {}).name || `Unknown item #${id}`;

    const SOURCES = {
        vanilla: { label: 'Vanilla', severity: 'info' },
        giftbag: { label: 'Gift Bag', severity: 'warn' },
        overhaul: { label: 'Crafting Overhaul', severity: 'success' }
    };
    const source = key => SOURCES[key] || { label: key, severity: 'secondary' };

    // [3, 3, 5] -> [{ id: 3, name, count: 2 }, { id: 5, name, count: 1 }]
    function groupIds(ids) {
        const counts = new Map();
        ids.forEach(id => counts.set(id, (counts.get(id) || 0) + 1));
        return [...counts].map(([id, count]) => ({ id, name: itemName(id), count }));
    }

    const craftedBy = new Map(); // itemId -> number of recipes that produce it
    const usedIn = new Map();    // itemId -> number of recipes that use it (ingredient or station)
    const bump = (map, id) => map.set(id, (map.get(id) || 0) + 1);

    // Display rows for tables: the recipe plus resolved names and search text.
    const rows = recipes.map(r => {
        const ingredients = groupIds(r.ingredientItemIds);
        const byproducts = groupIds(r.byproductItemIds || []);
        const producedIds = [r.craftedItemId, ...byproducts.map(b => b.id)];
        producedIds.forEach(id => bump(craftedBy, id));
        new Set([...r.ingredientItemIds, r.stationItemId].filter(Boolean)).forEach(id => bump(usedIn, id));

        // Item names plus their other spellings, for searching.
        const namesOf = ids => ids.filter(Boolean)
            .flatMap(id => { const it = itemsById.get(id); return it ? [it.name, ...it.aliases] : []; })
            .join(' | ').toLowerCase();

        return {
            ...r,
            craftedName: itemName(r.craftedItemId),
            stationName: r.stationItemId ? itemName(r.stationItemId) : '',
            sourceLabel: source(r.source).label,
            sourceSeverity: source(r.source).severity,
            categoriesText: r.categories.join(', '),
            ingredients,
            byproducts,
            producedIds,
            // Lowercase search text per table column (keys match RecipesTable's column keys).
            search: {
                crafts: namesOf([r.craftedItemId, ...(r.byproductItemIds || [])]),
                ingredients: namesOf(r.ingredientItemIds),
                station: namesOf([r.stationItemId]),
                source: source(r.source).label.toLowerCase(),
                category: r.categories.join(' | ').toLowerCase(),
                notes: (r.notes || '').toLowerCase()
            }
        };
    });

    window.DataIndex = {
        items,
        itemsById,
        rows,
        itemName,
        source,
        craftedByCount: id => craftedBy.get(id) || 0,
        usedInCount: id => usedIn.get(id) || 0
    };
})();
