// <RecipesTable :filters="[...]" />
//
// Table of recipes. Clicking any item opens a modal with that item's details and another
// RecipesTable listing the recipes that craft it, so the table is recursive.
//
// Props:
//   filters       Array of { type, value }. All filters must match. Supported types:
//                   'itemId'    - recipes that produce item `value` (as the crafted item or a byproduct)
//                   'recipeIds' - recipes whose id is in the array `value`
//   emptyMessage  Text shown when no recipe matches.
//
// The star column marks favorites (window.Favorites, saved in localStorage).
//
// Each column header has a checkbox choosing whether the search box looks in that column.
// The choice is shared by every RecipesTable and saved in localStorage.
window.Components = window.Components || {};

const SEARCH_COLUMNS_STORAGE_KEY = 'dos2db_recipes_table_filters';
const SEARCH_COLUMN_KEYS = ['crafts', 'ingredients', 'station', 'source', 'category', 'notes'];
const DEFAULT_SEARCH_COLUMNS = ['crafts'];

function loadSearchColumns() {
    try {
        const saved = JSON.parse(localStorage.getItem(SEARCH_COLUMNS_STORAGE_KEY));
        if (Array.isArray(saved)) return saved.filter(key => SEARCH_COLUMN_KEYS.includes(key));
    } catch (e) { /* missing or invalid: use the default */ }
    return [...DEFAULT_SEARCH_COLUMNS];
}

const searchColumns = Vue.reactive(loadSearchColumns());

// Header slot with the "search this column" checkbox. Clicks and keys are stopped so they
// don't also sort the column.
const searchToggle = key => `
    <template #header>
        <span class="column-search-toggle" @click.stop @keydown.stop
              v-tooltip.top="'Include this column when searching'">
            <Checkbox binary inputId="search-${key}" :modelValue="isSearched('${key}')"
                      @update:modelValue="setSearched('${key}', $event)"
                      aria-label="Include this column when searching" />
        </span>
    </template>`;

// Item dialogs can stack (a dialog's table opens another dialog). PrimeVue's own Escape
// handling would close every open dialog at once, so it is turned off and Escape closes
// only the top one.
const openItemDialogs = [];
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && openItemDialogs.length) {
        openItemDialogs[openItemDialogs.length - 1].dialogVisible = false;
    }
});

window.Components.RecipesTable = {
    name: 'RecipesTable',
    props: {
        filters: { type: Array, default: () => [] },
        emptyMessage: { type: String, default: 'No recipes found.' }
    },
    data() {
        return {
            search: '',
            selectedItemId: null,
            dialogVisible: false
        };
    },
    computed: {
        filteredRows() {
            const terms = this.search.toLowerCase().split(/\s+/).filter(Boolean);
            const columns = [...searchColumns];
            // Every typed word must appear in at least one of the ticked columns.
            const matchesSearch = row => !columns.length ||
                terms.every(t => columns.some(c => row.search[c].includes(t)));
            return DataIndex.rows.filter(row =>
                this.filters.every(f => this.matchesFilter(row, f)) && matchesSearch(row));
        },
        searchPlaceholder() {
            return searchColumns.length ? 'Search recipes...' : 'Tick a column to search';
        },
        selectedItem() {
            return this.selectedItemId ? DataIndex.itemsById.get(this.selectedItemId) : null;
        },
        selectedItemFilters() {
            return this.selectedItem ? [{ type: 'itemId', value: this.selectedItem.id }] : [];
        }
    },
    watch: {
        dialogVisible(visible) {
            const i = openItemDialogs.indexOf(this);
            if (visible && i < 0) openItemDialogs.push(this);
            if (!visible && i >= 0) openItemDialogs.splice(i, 1);
        }
    },
    beforeUnmount() {
        const i = openItemDialogs.indexOf(this);
        if (i >= 0) openItemDialogs.splice(i, 1);
    },
    methods: {
        plural: (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`,
        isSearched: key => searchColumns.includes(key),
        setSearched(key, checked) {
            const i = searchColumns.indexOf(key);
            if (checked && i < 0) searchColumns.push(key);
            if (!checked && i >= 0) searchColumns.splice(i, 1);
            localStorage.setItem(SEARCH_COLUMNS_STORAGE_KEY, JSON.stringify([...searchColumns]));
        },
        matchesFilter(row, filter) {
            switch (filter.type) {
                case 'itemId': return row.producedIds.includes(filter.value);
                case 'recipeIds': return filter.value.includes(row.id);
                default:
                    console.warn('RecipesTable: unknown filter type', filter);
                    return true;
            }
        },
        openItem(id) {
            this.selectedItemId = id;
            this.dialogVisible = true;
        },
        isFavorite: id => Favorites.isFavorite(id),
        toggleFavorite: id => Favorites.toggle(id),
        craftedByCount: id => DataIndex.craftedByCount(id),
        usedInCount: id => DataIndex.usedInCount(id)
    },
    template: `
        <div class="recipes-table">
            <DataTable :value="filteredRows" dataKey="id" size="small" stripedRows removableSort
                       paginator :rows="25" :rowsPerPageOptions="[10, 25, 50, 100]">
                <template #header>
                    <div class="recipes-table-header">
                        <IconField>
                            <InputIcon class="pi pi-search" />
                            <InputText v-model="search" :placeholder="searchPlaceholder" />
                        </IconField>
                        <span class="recipes-table-count">{{ plural(filteredRows.length, 'recipe') }}</span>
                    </div>
                </template>
                <template #empty>{{ emptyMessage }}</template>

                <Column class="recipe-favorite-cell">
                    <template #body="{ data }">
                        <button type="button" class="favorite-toggle" :class="{ 'is-favorite': isFavorite(data.id) }"
                                :aria-pressed="isFavorite(data.id)"
                                :aria-label="isFavorite(data.id) ? 'Remove from favorites' : 'Add to favorites'"
                                :title="isFavorite(data.id) ? 'Remove from favorites' : 'Add to favorites'"
                                @click="toggleFavorite(data.id)">
                            <i :class="isFavorite(data.id) ? 'pi pi-star-fill' : 'pi pi-star'"></i>
                        </button>
                    </template>
                </Column>

                <Column field="craftedName" header="Crafts" sortable>
                    ${searchToggle('crafts')}
                    <template #body="{ data }">
                        <button type="button" class="item-link item-link--crafted" @click="openItem(data.craftedItemId)">
                            <span v-if="data.craftedQuantity > 1" class="item-count">{{ data.craftedQuantity }}×</span>{{ data.craftedName }}
                        </button>
                        <div v-if="data.byproducts.length" class="recipe-byproducts">
                            <span class="recipe-label">Also gives</span>
                            <button v-for="b in data.byproducts" :key="b.id" type="button" class="item-link" @click="openItem(b.id)">
                                <span v-if="b.count > 1" class="item-count">{{ b.count }}×</span>{{ b.name }}
                            </button>
                        </div>
                    </template>
                </Column>

                <Column header="Ingredients">
                    ${searchToggle('ingredients')}
                    <template #body="{ data }">
                        <div class="recipe-ingredients">
                            <button v-for="ing in data.ingredients" :key="ing.id" type="button" class="item-link" @click="openItem(ing.id)">
                                <span v-if="ing.count > 1" class="item-count">{{ ing.count }}×</span>{{ ing.name }}
                            </button>
                        </div>
                    </template>
                </Column>

                <Column field="stationName" header="Station" sortable>
                    ${searchToggle('station')}
                    <template #body="{ data }">
                        <button v-if="data.stationItemId" type="button" class="item-link" @click="openItem(data.stationItemId)">
                            {{ data.stationName }}
                        </button>
                    </template>
                </Column>

                <Column field="sourceLabel" header="Source" sortable>
                    ${searchToggle('source')}
                    <template #body="{ data }">
                        <Tag :value="data.sourceLabel" :severity="data.sourceSeverity" />
                    </template>
                </Column>

                <Column field="categoriesText" header="Category" sortable>
                    ${searchToggle('category')}
                </Column>

                <Column field="notes" header="Notes">
                    ${searchToggle('notes')}
                    <template #body="{ data }">
                        <span class="recipe-notes">{{ data.notes }}</span>
                    </template>
                </Column>
            </DataTable>

            <Dialog v-model:visible="dialogVisible" modal dismissableMask :closeOnEscape="false"
                    :header="selectedItem ? selectedItem.name : ''"
                    :style="{ width: 'min(1200px, 95vw)' }">
                <template v-if="selectedItem">
                    <div class="item-details">
                        <p v-if="selectedItem.aliases.length" class="item-aliases">
                            Also written as: {{ selectedItem.aliases.join(', ') }}
                        </p>
                        <p class="item-stats">
                            Crafted by {{ plural(craftedByCount(selectedItem.id), 'recipe') }} ·
                            Used in {{ plural(usedInCount(selectedItem.id), 'recipe') }}
                        </p>
                    </div>
                    <h3 class="item-section-title">Recipes that craft {{ selectedItem.name }}</h3>
                    <RecipesTable :filters="selectedItemFilters"
                                  emptyMessage="No recipes craft this item." />
                </template>
            </Dialog>
        </div>
    `
};
