import { test, expect } from '@playwright/test';

test.describe('Planner E2E (Desktop & Mobile)', () => {
  test('loads app, adds task with reminder, organizes day and switches views without horizontal overflow', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Planner');

    // Cargar datos de ejemplo
    await page.getByRole('button', { name: 'Cargar ejemplo' }).click();
    await expect(page.locator('.scheduled-block')).toHaveCount(3);

    // Añadir tarea al buzón con recordatorio
    await page.getByPlaceholder('Nueva tarea o hábito...').fill('Test E2E');
    await page.getByLabel('Recordatorio').first().selectOption({ label: '10 min antes' });
    await page.getByRole('button', { name: 'Añadir' }).click();

    await expect(page.locator('.task-card', { hasText: 'Test E2E' })).toBeVisible();

    // Organizar el día
    await page.getByRole('button', { name: 'Organizar mi día' }).click();
    await expect(page.locator('.scheduled-block', { hasText: 'Test E2E' })).toBeVisible();

    // Cambiar a vista Semana y Mes
    await page.getByRole('button', { name: 'Semana', exact: true }).click();
    await expect(page.locator('.week-overview')).toBeVisible();

    await page.getByRole('button', { name: 'Mes', exact: true }).click();
    await expect(page.locator('.month-overview')).toBeVisible();

    await page.getByRole('button', { name: 'Día', exact: true }).click();
    await expect(page.locator('.timeline-grid')).toBeVisible();

    // Verificar que no hay desbordamiento horizontal (responsive)
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });
});
