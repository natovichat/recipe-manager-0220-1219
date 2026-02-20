class RecipeManager {
    constructor() {
        this.storageKey = 'recipe-manager-data';
        this.firstLoadKey = 'recipe-manager-first-load';
        this.recipes = [];
        this.editingId = null;
        this.searchDebounceTimer = null;
        this.maxIngredients = 20;
        
        this.init();
    }

    init() {
        this.loadRecipes();
        this.setupEventListeners();
        this.updateCategoryFilter();
        this.renderRecipes();
        this.checkFirstLoad();
    }

    generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    loadRecipes() {
        try {
            const data = localStorage.getItem(this.storageKey);
            this.recipes = data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Failed to load recipes:', error);
            this.showToast('Failed to load recipes. Using temporary storage.', 'error');
            this.recipes = [];
        }
    }

    saveRecipes() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.recipes));
        } catch (error) {
            console.error('Failed to save recipes:', error);
            if (error.name === 'QuotaExceededError') {
                this.showToast('Storage quota exceeded. Please delete some recipes.', 'error');
            } else {
                this.showToast('Failed to save recipes.', 'error');
            }
        }
    }

    addRecipe(recipeData) {
        const recipe = {
            id: this.generateId(),
            title: recipeData.title,
            ingredients: recipeData.ingredients,
            instructions: recipeData.instructions,
            cookingTime: recipeData.cookingTime,
            servings: parseInt(recipeData.servings),
            category: recipeData.category,
            isFavorite: recipeData.isFavorite || false,
            createdAt: Date.now()
        };
        
        this.recipes.unshift(recipe);
        this.saveRecipes();
        this.updateCategoryFilter();
        this.renderRecipes();
        this.showToast('Recipe added successfully!', 'success');
        
        setTimeout(() => {
            const firstCard = document.querySelector('.recipe-card');
            if (firstCard) {
                firstCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }

    updateRecipe(id, recipeData) {
        const index = this.recipes.findIndex(r => r.id === id);
        if (index === -1) return;
        
        this.recipes[index] = {
            ...this.recipes[index],
            title: recipeData.title,
            ingredients: recipeData.ingredients,
            instructions: recipeData.instructions,
            cookingTime: recipeData.cookingTime,
            servings: parseInt(recipeData.servings),
            category: recipeData.category,
            isFavorite: recipeData.isFavorite
        };
        
        this.saveRecipes();
        this.updateCategoryFilter();
        this.renderRecipes();
        this.showToast('Recipe updated successfully!', 'success');
    }

    deleteRecipe(id) {
        const recipe = this.getRecipe(id);
        if (!recipe) return;
        
        if (!confirm(`Are you sure you want to delete "${recipe.title}"?`)) {
            return;
        }
        
        this.recipes = this.recipes.filter(r => r.id !== id);
        this.saveRecipes();
        this.updateCategoryFilter();
        this.renderRecipes();
        this.showToast('Recipe deleted successfully!', 'success');
    }

    getRecipe(id) {
        return this.recipes.find(r => r.id === id);
    }

    getAllRecipes() {
        return this.recipes;
    }

    searchRecipes(query) {
        if (!query) return this.recipes;
        const lowerQuery = query.toLowerCase();
        return this.recipes.filter(r => 
            r.title.toLowerCase().includes(lowerQuery)
        );
    }

    filterByCategory(category) {
        if (!category) return this.recipes;
        return this.recipes.filter(r => r.category === category);
    }

    filterByFavorites(recipes) {
        return recipes.filter(r => r.isFavorite);
    }

    toggleFavorite(id) {
        const recipe = this.getRecipe(id);
        if (!recipe) return;
        
        recipe.isFavorite = !recipe.isFavorite;
        this.saveRecipes();
        this.renderRecipes();
        
        const status = recipe.isFavorite ? 'added to' : 'removed from';
        this.showToast(`Recipe ${status} favorites`, 'success');
    }

    exportRecipes() {
        if (this.recipes.length === 0) {
            this.showToast('No recipes to export', 'error');
            return;
        }

        const timestamp = new Date().toLocaleString();
        let exportText = `Recipe Manager Export\n`;
        exportText += `Exported ${this.recipes.length} recipe${this.recipes.length !== 1 ? 's' : ''} on ${timestamp}\n`;
        exportText += `${'='.repeat(60)}\n\n`;

        this.recipes.forEach((recipe, index) => {
            exportText += `${recipe.title}\n`;
            exportText += `Category: ${recipe.category}\n`;
            exportText += `Cooking Time: ${recipe.cookingTime} | Servings: ${recipe.servings}\n`;
            exportText += `${recipe.isFavorite ? '⭐ Favorite\n' : ''}\n`;
            exportText += `Ingredients:\n`;
            recipe.ingredients.forEach(ing => {
                exportText += `  - ${ing}\n`;
            });
            exportText += `\nInstructions:\n${recipe.instructions}\n`;
            
            if (index < this.recipes.length - 1) {
                exportText += `\n${'-'.repeat(60)}\n\n`;
            }
        });

        const blob = new Blob([exportText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'recipes-export.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showToast('Recipes exported successfully!', 'success');
    }

    checkFirstLoad() {
        const hasLoaded = localStorage.getItem(this.firstLoadKey);
        if (!hasLoaded && this.recipes.length === 0) {
            this.loadSampleData();
            localStorage.setItem(this.firstLoadKey, 'true');
        }
    }

    loadSampleData() {
        const samples = [
            {
                title: 'Classic Pancakes',
                ingredients: [
                    '2 cups all-purpose flour',
                    '2 tablespoons sugar',
                    '2 teaspoons baking powder',
                    '1 teaspoon salt',
                    '2 eggs',
                    '1.5 cups milk',
                    '4 tablespoons melted butter'
                ],
                instructions: 'Mix dry ingredients in a large bowl. In another bowl, whisk eggs, milk, and melted butter. Pour wet ingredients into dry ingredients and stir until just combined. Heat a griddle over medium heat and lightly grease. Pour 1/4 cup batter for each pancake. Cook until bubbles form on surface, then flip and cook until golden brown.',
                cookingTime: '20 minutes',
                servings: 4,
                category: 'Breakfast',
                isFavorite: true
            },
            {
                title: 'Chicken Caesar Salad',
                ingredients: [
                    '2 chicken breasts',
                    '1 head romaine lettuce',
                    '1/2 cup Caesar dressing',
                    '1/2 cup parmesan cheese',
                    '1 cup croutons',
                    'Salt and pepper to taste'
                ],
                instructions: 'Season chicken breasts with salt and pepper. Grill over medium-high heat for 6-7 minutes per side until cooked through. Let rest for 5 minutes, then slice. Chop romaine lettuce and place in a large bowl. Add Caesar dressing and toss to coat. Top with sliced chicken, parmesan cheese, and croutons.',
                cookingTime: '25 minutes',
                servings: 2,
                category: 'Lunch',
                isFavorite: false
            },
            {
                title: 'Chocolate Chip Cookies',
                ingredients: [
                    '2 1/4 cups all-purpose flour',
                    '1 teaspoon baking soda',
                    '1 teaspoon salt',
                    '1 cup butter, softened',
                    '3/4 cup sugar',
                    '3/4 cup brown sugar',
                    '2 eggs',
                    '2 teaspoons vanilla extract',
                    '2 cups chocolate chips'
                ],
                instructions: 'Preheat oven to 375°F. Mix flour, baking soda, and salt in a bowl. In another bowl, beat butter and sugars until creamy. Add eggs and vanilla, beat well. Gradually stir in flour mixture. Fold in chocolate chips. Drop rounded tablespoons of dough onto ungreased cookie sheets. Bake 9-11 minutes or until golden brown. Cool on baking sheet for 2 minutes before removing.',
                cookingTime: '30 minutes',
                servings: 48,
                category: 'Dessert',
                isFavorite: true
            }
        ];

        samples.forEach(sample => {
            const recipe = {
                id: this.generateId(),
                ...sample,
                createdAt: Date.now()
            };
            this.recipes.push(recipe);
        });

        this.saveRecipes();
    }

    setupEventListeners() {
        document.getElementById('addRecipeBtn').addEventListener('click', () => this.openModal());
        document.getElementById('addRecipeEmptyBtn')?.addEventListener('click', () => this.openModal());
        document.getElementById('closeModalBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportRecipes());

        const modal = document.getElementById('recipeModal');
        modal.querySelector('.modal-backdrop').addEventListener('click', () => this.closeModal());

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.style.display !== 'none') {
                this.closeModal();
            }
        });

        document.getElementById('recipeForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        document.getElementById('searchInput').addEventListener('input', (e) => {
            clearTimeout(this.searchDebounceTimer);
            this.searchDebounceTimer = setTimeout(() => {
                this.renderRecipes();
                this.updateClearSearchButton();
            }, 300);
        });

        document.getElementById('clearSearchBtn').addEventListener('click', () => {
            document.getElementById('searchInput').value = '';
            this.renderRecipes();
            this.updateClearSearchButton();
        });

        document.getElementById('categoryFilter').addEventListener('change', () => {
            this.renderRecipes();
        });

        document.getElementById('favoritesOnlyFilter').addEventListener('change', () => {
            this.renderRecipes();
        });

        document.getElementById('recipeCategory').addEventListener('change', (e) => {
            const customGroup = document.getElementById('customCategoryGroup');
            if (e.target.value === 'Other') {
                customGroup.style.display = 'block';
                document.getElementById('customCategory').required = true;
            } else {
                customGroup.style.display = 'none';
                document.getElementById('customCategory').required = false;
            }
        });

        document.getElementById('addIngredientBtn').addEventListener('click', () => {
            this.addIngredientInput();
        });

        document.getElementById('ingredientsContainer').addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-ingredient')) {
                e.target.closest('.ingredient-input-group').remove();
                this.validateForm();
            }
        });

        const formInputs = document.querySelectorAll('#recipeForm input, #recipeForm textarea, #recipeForm select');
        formInputs.forEach(input => {
            input.addEventListener('input', () => this.validateForm());
        });

        document.getElementById('ingredientsContainer').addEventListener('input', () => {
            this.validateForm();
        });
    }

    updateClearSearchButton() {
        const searchInput = document.getElementById('searchInput');
        const clearBtn = document.getElementById('clearSearchBtn');
        clearBtn.style.display = searchInput.value ? 'block' : 'none';
    }

    openModal(recipeId = null) {
        this.editingId = recipeId;
        const modal = document.getElementById('recipeModal');
        const modalTitle = document.getElementById('modalTitle');
        const submitBtnText = document.getElementById('submitBtnText');
        const form = document.getElementById('recipeForm');

        form.reset();
        this.clearErrors();
        document.getElementById('customCategoryGroup').style.display = 'none';
        
        if (recipeId) {
            const recipe = this.getRecipe(recipeId);
            if (recipe) {
                modalTitle.textContent = 'Edit Recipe';
                submitBtnText.textContent = 'Update Recipe';
                this.populateForm(recipe);
            }
        } else {
            modalTitle.textContent = 'Add Recipe';
            submitBtnText.textContent = 'Add Recipe';
            document.getElementById('ingredientsContainer').innerHTML = '';
            this.addIngredientInput();
            this.addIngredientInput();
            this.addIngredientInput();
        }

        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        setTimeout(() => {
            document.getElementById('recipeTitle').focus();
        }, 100);

        this.validateForm();
    }

    closeModal() {
        const modal = document.getElementById('recipeModal');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        this.editingId = null;
        document.getElementById('recipeForm').reset();
        this.clearErrors();
    }

    populateForm(recipe) {
        document.getElementById('recipeTitle').value = recipe.title;
        document.getElementById('cookingTime').value = recipe.cookingTime;
        document.getElementById('servings').value = recipe.servings;
        document.getElementById('instructions').value = recipe.instructions;
        document.getElementById('isFavorite').checked = recipe.isFavorite;

        const categorySelect = document.getElementById('recipeCategory');
        const standardCategories = ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Appetizer', 'Beverage'];
        
        if (standardCategories.includes(recipe.category)) {
            categorySelect.value = recipe.category;
        } else {
            categorySelect.value = 'Other';
            document.getElementById('customCategoryGroup').style.display = 'block';
            document.getElementById('customCategory').value = recipe.category;
            document.getElementById('customCategory').required = true;
        }

        const container = document.getElementById('ingredientsContainer');
        container.innerHTML = '';
        recipe.ingredients.forEach(ingredient => {
            this.addIngredientInput(ingredient);
        });
    }

    addIngredientInput(value = '') {
        const container = document.getElementById('ingredientsContainer');
        const currentCount = container.querySelectorAll('.ingredient-input-group').length;
        
        if (currentCount >= this.maxIngredients) {
            this.showToast(`Maximum ${this.maxIngredients} ingredients allowed`, 'error');
            return;
        }

        const group = document.createElement('div');
        group.className = 'ingredient-input-group';
        group.innerHTML = `
            <input type="text" class="ingredient-input" placeholder="Enter ingredient" value="${value}" aria-label="Ingredient">
            <button type="button" class="remove-ingredient" aria-label="Remove ingredient">×</button>
        `;
        container.appendChild(group);
    }

    getIngredientsFromForm() {
        const inputs = document.querySelectorAll('.ingredient-input');
        return Array.from(inputs)
            .map(input => input.value.trim())
            .filter(value => value.length > 0);
    }

    validateForm() {
        const title = document.getElementById('recipeTitle').value.trim();
        const category = document.getElementById('recipeCategory').value;
        const customCategory = document.getElementById('customCategory').value.trim();
        const cookingTime = document.getElementById('cookingTime').value.trim();
        const servings = document.getElementById('servings').value;
        const instructions = document.getElementById('instructions').value.trim();
        const ingredients = this.getIngredientsFromForm();

        let isValid = true;
        this.clearErrors();

        if (!title) {
            this.showError('titleError', 'Title is required');
            isValid = false;
        }

        if (!category) {
            isValid = false;
        }

        if (category === 'Other' && !customCategory) {
            isValid = false;
        }

        if (!cookingTime) {
            isValid = false;
        }

        if (!servings || servings < 1) {
            isValid = false;
        }

        if (ingredients.length === 0) {
            this.showError('ingredientsError', 'At least one ingredient is required');
            isValid = false;
        }

        if (!instructions) {
            this.showError('instructionsError', 'Instructions are required');
            isValid = false;
        }

        document.getElementById('submitBtn').disabled = !isValid;
        return isValid;
    }

    showError(elementId, message) {
        const errorElement = document.getElementById(elementId);
        if (errorElement) {
            errorElement.textContent = message;
        }
    }

    clearErrors() {
        document.querySelectorAll('.error-message').forEach(el => {
            el.textContent = '';
        });
    }

    handleFormSubmit() {
        if (!this.validateForm()) return;

        const categorySelect = document.getElementById('recipeCategory');
        let category = categorySelect.value;
        
        if (category === 'Other') {
            category = document.getElementById('customCategory').value.trim();
            category = category.charAt(0).toUpperCase() + category.slice(1);
        }

        const recipeData = {
            title: document.getElementById('recipeTitle').value.trim(),
            category: category,
            cookingTime: document.getElementById('cookingTime').value.trim(),
            servings: document.getElementById('servings').value,
            ingredients: this.getIngredientsFromForm(),
            instructions: document.getElementById('instructions').value.trim(),
            isFavorite: document.getElementById('isFavorite').checked
        };

        if (this.editingId) {
            this.updateRecipe(this.editingId, recipeData);
        } else {
            this.addRecipe(recipeData);
        }

        this.closeModal();
    }

    getFilteredRecipes() {
        let filtered = this.recipes;

        const searchQuery = document.getElementById('searchInput').value.trim();
        if (searchQuery) {
            filtered = this.searchRecipes(searchQuery);
        }

        const category = document.getElementById('categoryFilter').value;
        if (category) {
            filtered = filtered.filter(r => r.category === category);
        }

        const favoritesOnly = document.getElementById('favoritesOnlyFilter').checked;
        if (favoritesOnly) {
            filtered = this.filterByFavorites(filtered);
        }

        return filtered;
    }

    renderRecipes() {
        const grid = document.getElementById('recipesGrid');
        const emptyState = document.getElementById('emptyState');
        const resultsInfo = document.getElementById('resultsInfo');
        
        const filteredRecipes = this.getFilteredRecipes();
        
        if (this.recipes.length === 0) {
            grid.innerHTML = '';
            emptyState.style.display = 'block';
            resultsInfo.textContent = '';
            return;
        }

        emptyState.style.display = 'none';

        if (filteredRecipes.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <div class="empty-icon">🔍</div>
                    <h2>No Results Found</h2>
                    <p>Try adjusting your search or filters</p>
                </div>
            `;
            resultsInfo.textContent = 'No recipes match your filters';
            return;
        }

        resultsInfo.textContent = `Showing ${filteredRecipes.length} recipe${filteredRecipes.length !== 1 ? 's' : ''}`;

        grid.innerHTML = filteredRecipes.map(recipe => `
            <article class="recipe-card">
                <div class="recipe-header">
                    <h3 class="recipe-title">${this.escapeHtml(recipe.title)}</h3>
                    <span class="favorite-star ${recipe.isFavorite ? 'active' : ''}" 
                          data-id="${recipe.id}" 
                          role="button"
                          tabindex="0"
                          aria-label="${recipe.isFavorite ? 'Remove from favorites' : 'Add to favorites'}"
                          onclick="recipeManager.toggleFavorite('${recipe.id}')"
                          onkeypress="if(event.key==='Enter')recipeManager.toggleFavorite('${recipe.id}')">
                        ${recipe.isFavorite ? '★' : '☆'}
                    </span>
                </div>
                <div class="recipe-meta">
                    <span class="category-badge">${this.escapeHtml(recipe.category)}</span>
                    <span class="meta-item">⏱️ ${this.escapeHtml(recipe.cookingTime)}</span>
                    <span class="meta-item">🍽️ ${recipe.servings} servings</span>
                </div>
                <div class="recipe-ingredients">
                    <h4>Ingredients:</h4>
                    <div class="ingredients-preview">
                        ${recipe.ingredients.slice(0, 3).map(i => this.escapeHtml(i)).join(', ')}${recipe.ingredients.length > 3 ? '...' : ''}
                    </div>
                </div>
                <div class="recipe-instructions">
                    ${this.escapeHtml(recipe.instructions)}
                </div>
                <div class="recipe-actions">
                    <button class="btn btn-edit" onclick="recipeManager.openModal('${recipe.id}')" aria-label="Edit ${this.escapeHtml(recipe.title)}">
                        Edit
                    </button>
                    <button class="btn btn-delete" onclick="recipeManager.deleteRecipe('${recipe.id}')" aria-label="Delete ${this.escapeHtml(recipe.title)}">
                        Delete
                    </button>
                </div>
            </article>
        `).join('');
    }

    updateCategoryFilter() {
        const categoryFilter = document.getElementById('categoryFilter');
        const currentValue = categoryFilter.value;
        
        const categories = [...new Set(this.recipes.map(r => r.category))].sort();
        
        categoryFilter.innerHTML = '<option value="">All Categories</option>';
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });

        if (categories.includes(currentValue)) {
            categoryFilter.value = currentValue;
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.style.display = 'block';

        setTimeout(() => {
            toast.style.display = 'none';
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

let recipeManager;

document.addEventListener('DOMContentLoaded', () => {
    recipeManager = new RecipeManager();
});
