window.Pages = window.Pages || {};

window.Pages.Crafting = {
    name: 'CraftingPage',
    template: `
        <section>
            <h1 class="page-title">Crafting</h1>
            <p class="page-subtitle">
                Recipes from the base game, the Larian Gift Bags and the Crafting Overhaul mod.
                Click any item to see how it is crafted.
            </p>

            <Card>
                <template #content>
                    <RecipesTable />
                </template>
            </Card>
        </section>
    `
};
