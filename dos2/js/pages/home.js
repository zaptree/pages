window.Pages = window.Pages || {};

window.Pages.Home = {
    name: 'HomePage',
    template: `
        <section>
            <h1 class="page-title">Divinity DB</h1>
            <p class="page-subtitle">Tools and reference data for Divinity: Original Sin 2.</p>

            <div class="card-grid">
                <Card>
                    <template #title>
                        <i class="pi pi-hammer"></i> Crafting
                    </template>
                    <template #content>
                        <p style="margin: 0">
                            Search crafting recipes from the base game and the Crafting Overhaul mod.
                        </p>
                    </template>
                    <template #footer>
                        <Button label="Open crafting" icon="pi pi-arrow-right" iconPos="right"
                                @click="$router.push('/crafting')" />
                    </template>
                </Card>
            </div>
        </section>
    `
};
