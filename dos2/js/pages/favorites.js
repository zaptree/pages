window.Pages = window.Pages || {};

window.Pages.Favorites = {
    name: 'FavoritesPage',
    data() {
        return {
            shareTitle: '',
            shareUrl: '',
            copied: false
        };
    },
    computed: {
        // Favorites.ids is reactive, so un-starring a recipe here removes it from the table.
        filters: () => [{ type: 'recipeIds', value: Favorites.ids }],
        favoriteCount: () => Favorites.ids.length
    },
    watch: {
        // A link made earlier is out of date once the title or favorites change.
        shareTitle() { this.shareUrl = ''; },
        favoriteCount() { this.shareUrl = ''; }
    },
    methods: {
        // Builds a link to the Exported Recipes page (#/exported?recipeIds=..&pageTitle=..)
        // and copies it to the clipboard.
        async share() {
            const query = { recipeIds: [...Favorites.ids].sort((a, b) => a - b).join(',') };
            if (this.shareTitle.trim()) query.pageTitle = this.shareTitle.trim();
            const href = this.$router.resolve({ path: '/exported', query }).href;
            this.shareUrl = new URL(href, window.location.href).href;
            this.copied = false;
            try {
                await navigator.clipboard.writeText(this.shareUrl);
                this.copied = true;
            } catch (e) {
                // Clipboard not available (e.g. browser blocks it): the link is shown to copy by hand.
            }
        },
        selectAll(event) {
            event.target.select();
        }
    },
    template: `
        <section>
            <h1 class="page-title">Favorite Recipes</h1>
            <p class="page-subtitle">
                Recipes you starred. They are saved in this browser.
            </p>

            <Card class="share-card">
                <template #content>
                    <div class="share-form">
                        <InputText v-model="shareTitle" placeholder="Title for the shared list (optional)"
                                   aria-label="Title for the shared list" class="share-title" />
                        <Button label="Share" icon="pi pi-share-alt" :disabled="!favoriteCount" @click="share" />
                    </div>
                    <div v-if="shareUrl" class="share-result">
                        <InputText :value="shareUrl" readonly fluid aria-label="Share link" @focus="selectAll" />
                        <div class="share-result-actions">
                            <span v-if="copied" class="share-copied"><i class="pi pi-check"></i> Link copied</span>
                            <span v-else class="share-copied">Copy the link above</span>
                            <a :href="shareUrl" target="_blank" rel="noopener">Open link</a>
                        </div>
                    </div>
                </template>
            </Card>

            <Card>
                <template #content>
                    <RecipesTable :filters="filters"
                                  emptyMessage="No favorite recipes yet. Click the star next to a recipe to add it." />
                </template>
            </Card>
        </section>
    `
};
