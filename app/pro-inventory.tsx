import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, EmptyState, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, StatTile } from '@/src/components/ui/Layout';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

const EXPIRY_CUTOFF = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

export default function ProInventoryScreen() {
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const { palette, proSettings, showToast } = useDuChef();
  const { inventory, recipes, adjustInventory, addInventoryItem, addRecipe } = useDemoData();
  const [newItem, setNewItem] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newCost, setNewCost] = useState('10');
  const [recipeName, setRecipeName] = useState('');
  const [recipeIngredients, setRecipeIngredients] = useState('');
  const [recipeSteps, setRecipeSteps] = useState('');

  const myInventory = useMemo(
    () => inventory.filter((item) => item.chefId === proSettings.activeChefId),
    [inventory, proSettings.activeChefId]
  );
  const myRecipes = recipes.filter((recipe) => recipe.chefId === proSettings.activeChefId);
  const stockedNames = myInventory
    .filter((item) => item.quantity > 0)
    .map((item) => item.name.toLowerCase());
  const recipeAvailable = (recipe: (typeof myRecipes)[number]) =>
    recipe.ingredients.length === 0 ||
    recipe.ingredients.every((ingredient) =>
      stockedNames.some((name) => ingredient.name.toLowerCase().includes(name) || name.includes(ingredient.name.toLowerCase()))
    );
  const lowStock = myInventory.filter((item) => item.quantity <= item.minQuantity);
  const expiring = myInventory.filter(
    (item) => item.expiresAt && item.expiresAt <= EXPIRY_CUTOFF
  );
  const stockValue = myInventory.reduce((acc, item) => acc + item.quantity * item.unitCostCents, 0);

  const addItem = () => {
    const qty = Number(newQty.replace(',', '.'));
    const cost = Number(newCost.replace(',', '.'));
    if (!newItem.trim() || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(cost) || cost < 0) {
      showToast('Dados inválidos', 'Informe nome, quantidade e custo válidos.', 'warning');
      return;
    }
    addInventoryItem({
      chefId: proSettings.activeChefId,
      name: newItem.trim(),
      category: 'Mercearia',
      unit: 'un',
      quantity: qty,
      minQuantity: 1,
      unitCostCents: Math.round(cost * 100),
    });
    setNewItem('');
    setNewQty('1');
    setNewCost('10');
    showToast('Item adicionado', 'Estoque local atualizado.', 'success');
  };

  const addTechnicalSheet = () => {
    if (!recipeName.trim()) {
      showToast('Informe o nome', 'A ficha técnica precisa de um nome.', 'warning');
      return;
    }
    const ingredients = recipeIngredients
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => ({
        id: `ingredient-${Date.now()}-${index}`,
        name: line,
        quantity: '1 porção',
        unitCostCents: 0,
        allergens: [],
      }));
    const steps = recipeSteps
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    addRecipe({
      chefId: proSettings.activeChefId,
      name: recipeName.trim(),
      yieldPortions: 4,
      prepMinutes: 30,
      ingredients,
      steps: steps.length > 0 ? steps : ['Preparar conforme o método do chef.'],
      allergens: [],
    });
    setRecipeName('');
    setRecipeIngredients('');
    setRecipeSteps('');
    showToast('Ficha técnica salva', 'Receita persistida localmente.', 'success');
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title="Estoque & Fichas técnicas"
          kicker="DUCHEF PRO · OPERAÇÃO"
          subtitle="Lotes, validade, custos, receitas e lista de compras em base local."
          icon="estoque"
          onBack={() => router.back()}
        />
        <ResponsiveGrid columns={isDesktop ? 4 : 2} gap={12}>
          <StatTile label="Itens" value={String(myInventory.length)} icon="estoque" tone="primary" />
          <StatTile label="Abaixo do mínimo" value={String(lowStock.length)} icon="compras" tone={lowStock.length > 0 ? 'warning' : 'success'} />
          <StatTile label="Vencendo em 7 dias" value={String(expiring.length)} icon="seguranca_alimentar" tone="warning" />
          <StatTile label="Valor em estoque" value={formatBRL(stockValue / 100)} icon="carteira" />
        </ResponsiveGrid>

        <View style={{ marginTop: 14 }}>
          <SectionCard title="Estoque do chef" subtitle="Ajustes são persistidos no repositório local" icon="estoque">
            {myInventory.length === 0 ? (
              <EmptyState icon="file-tray-outline" title="Estoque vazio" description="Adicione um item demonstrativo abaixo." />
            ) : (
              myInventory.map((item) => (
                <View key={item.id} style={[styles.itemRow, { borderColor: palette.border }]}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.itemName, { color: palette.text }]}>{item.name}</Text>
                    <Text style={[styles.hint, { color: palette.textMuted }]}>
                      {item.quantity} {item.unit} · mín. {item.minQuantity} · {formatBRL(item.unitCostCents / 100)}/{item.unit}
                      {item.expiresAt ? ` · val. ${item.expiresAt}` : ''}
                    </Text>
                    {item.quantity <= item.minQuantity ? (
                      <StatusPill label="Repor" tone="warning" />
                    ) : null}
                  </View>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => adjustInventory(item.id, -1)}
                      accessibilityLabel={`Diminuir ${item.name}`}
                      style={[styles.stepBtn, { borderColor: palette.borderStrong }]}
                    >
                      <Ionicons name="remove" size={15} color={palette.text} />
                    </Pressable>
                    <Pressable
                      onPress={() => adjustInventory(item.id, 1)}
                      accessibilityLabel={`Aumentar ${item.name}`}
                      style={[styles.stepBtn, { borderColor: palette.borderStrong }]}
                    >
                      <Ionicons name="add" size={15} color={palette.text} />
                    </Pressable>
                  </View>
                </View>
              ))
            )}
            <View style={styles.inlineForm}>
              <TextInput
                value={newItem}
                onChangeText={setNewItem}
                placeholder="Novo ingrediente"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { flex: 2, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
              />
              <TextInput
                value={newQty}
                onChangeText={setNewQty}
                placeholder="Qtd"
                keyboardType="numeric"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { width: 70, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
              />
              <TextInput
                value={newCost}
                onChangeText={setNewCost}
                placeholder="R$ un."
                keyboardType="numeric"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { width: 82, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
              />
              <Button label="Adicionar" size="sm" onPress={addItem} />
            </View>
          </SectionCard>
        </View>

        <View style={{ marginTop: 14 }}>
          <SectionCard title="Fichas técnicas & receitas" subtitle={`${myRecipes.length} fichas locais`} icon="receitas">
            {myRecipes.length === 0 ? (
              <EmptyState icon="book-outline" title="Nenhuma ficha técnica" description="Crie uma receita demonstrativa abaixo." />
            ) : (
              myRecipes.map((recipe) => (
                <View key={recipe.id} style={[styles.recipeCard, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                  <Text style={[styles.itemName, { color: palette.text }]}>{recipe.name}</Text>
                  <View style={styles.recipeStatus}>
                    <Text style={[styles.hint, { color: palette.textMuted }]}>
                      {recipe.yieldPortions} porções · {recipe.prepMinutes} min · {recipe.ingredients.length} ingredientes
                    </Text>
                    <StatusPill
                      label={recipeAvailable(recipe) ? 'Disponível no estoque' : 'Falta estoque'}
                      tone={recipeAvailable(recipe) ? 'success' : 'warning'}
                    />
                  </View>
                  {recipe.ingredients.map((ingredient) => (
                    <Text key={ingredient.id} style={[styles.hint, { color: palette.textSecondary }]}>
                      • {ingredient.name} — {ingredient.quantity}
                    </Text>
                  ))}
                  {recipe.steps.map((step, index) => (
                    <Text key={`${recipe.id}-step-${index}`} style={[styles.hint, { color: palette.textSecondary }]}>
                      {index + 1}. {step}
                    </Text>
                  ))}
                </View>
              ))
            )}
            <View style={{ gap: 6 }}>
              <TextInput
                value={recipeName}
                onChangeText={setRecipeName}
                placeholder="Nome da ficha técnica"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
              />
              <TextInput
                value={recipeIngredients}
                onChangeText={setRecipeIngredients}
                multiline
                placeholder="Ingredientes (um por linha)"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, styles.textarea, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
              />
              <TextInput
                value={recipeSteps}
                onChangeText={setRecipeSteps}
                multiline
                placeholder="Etapas (uma por linha)"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, styles.textarea, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
              />
              <Button label="Salvar ficha técnica" size="sm" onPress={addTechnicalSheet} />
            </View>
          </SectionCard>
        </View>

        <View style={{ marginTop: 14 }}>
          <SectionCard title="Lista de compras" icon="compras">
            {lowStock.length === 0 ? (
              <Text style={[styles.hint, { color: palette.textSecondary }]}>Nenhum item abaixo do mínimo.</Text>
            ) : (
              lowStock.map((item) => (
                <View key={item.id} style={styles.shoppingRow}>
                  <Ionicons name="cart-outline" size={16} color={palette.primary} />
                  <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>
                    Comprar {item.name} — mínimo {item.minQuantity} {item.unit}
                  </Text>
                </View>
              ))
            )}
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Persistência local; nenhuma compra real é realizada.
            </Text>
          </SectionCard>
        </View>
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth },
  itemName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.3, lineHeight: 17 },
  stepper: { flexDirection: 'row', gap: 6 },
  stepBtn: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  inlineForm: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 10, paddingVertical: 8, fontFamily: Fonts.regular, fontSize: 13.5 },
  textarea: { minHeight: 64, textAlignVertical: 'top' },
  recipeCard: { borderRadius: Radii.md, borderWidth: 1, padding: 11, gap: 3 },
  recipeStatus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  shoppingRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
});
