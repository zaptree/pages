// Shared list of recipes, opened from a link made on the Favorite Recipes page:
//   database.html#/exported?recipeIds=12,40,7&pageTitle=My%20list
// Not in the menu. The tab title is set from pageTitle in app.js (route meta).
window.Pages = window.Pages || {};

window.Pages.Exported = {
    name: 'ExportedPage',
    computed: {
        recipeIds() {
            return String(this.$route.query.recipeIds || '')
                .split(',')
                .map(s => Number(s.trim()))
                .filter(n => Number.isInteger(n) && n > 0);
        },
        pageTitle() {
            return String(this.$route.query.pageTitle || '').trim();
        },
        filters() {
            return [{ type: 'recipeIds', value: this.recipeIds }];
        },
        // Ids in the link that are not in the current data.
        missingCount() {
            const known = new Set(DataIndex.rows.map(r => r.id));
            return this.recipeIds.filter(id => !known.has(id)).length;
        }
    },
    template: `
        <section>
            <h1 class="page-title">{{ pageTitle || 'Exported Recipes' }}</h1>
            <p class="page-subtitle">A list of recipes someone shared. Star any you want to keep in your own favorites.</p>

            <Message v-if="!recipeIds.length" severity="warn" style="margin-bottom: 1rem">
                This link has no recipes in it.
            </Message>
            <Message v-else-if="missingCount" severity="warn" style="margin-bottom: 1rem">
                {{ missingCount === 1 ? '1 recipe in this link is' : missingCount + ' recipes in this link are' }}
                not in this version of the data.
            </Message>

            <Card>
                <template #content>
                    <RecipesTable :filters="filters" emptyMessage="No recipes to show." />
                </template>
            </Card>
        </section>
    `
};
