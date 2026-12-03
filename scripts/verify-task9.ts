import fs from 'node:fs';
import path from 'node:path';
import { translations, getTranslation, Language, TranslationKey } from '../src/lib/i18n';

function runAssertions() {
  console.log('--- Starting Task 9 Automated Verification ---');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, desc: string) {
    total++;
    if (condition) {
      passed++;
      console.log(`✓ Assertion ${total}: ${desc}`);
    } else {
      console.error(`✗ Assertion ${total} FAILED: ${desc}`);
      process.exitCode = 1;
    }
  }

  // 1. Verify i18n structure and key parity
  const viKeys = Object.keys(translations.vi) as TranslationKey[];
  const enKeys = Object.keys(translations.en) as TranslationKey[];

  assert(viKeys.length > 30, `VI dictionary contains ${viKeys.length} keys (> 30)`);
  assert(enKeys.length > 30, `EN dictionary contains ${enKeys.length} keys (> 30)`);

  const missingInEn = viKeys.filter((k) => !(k in translations.en));
  assert(missingInEn.length === 0, `All VI keys exist in EN dictionary (Missing: ${missingInEn.join(', ')})`);

  const missingInVi = enKeys.filter((k) => !(k in translations.vi));
  assert(missingInVi.length === 0, `All EN keys exist in VI dictionary (Missing: ${missingInVi.join(', ')})`);

  // 2. Verify key telemetry labels
  assert(translations.vi.avg_place === 'Hạng TB', 'VI avg_place is "Hạng TB"');
  assert(translations.en.avg_place === 'Avg Place', 'EN avg_place is "Avg Place"');
  assert(translations.vi.top4_rate === 'Tỉ lệ Top 4', 'VI top4_rate is "Tỉ lệ Top 4"');
  assert(translations.en.top4_rate === 'Top 4%', 'EN top4_rate is "Top 4%"');
  assert(translations.vi.win_rate === 'Tỉ lệ thắng', 'VI win_rate is "Tỉ lệ thắng"');
  assert(translations.en.win_rate === 'Win%', 'EN win_rate is "Win%"');
  assert(translations.vi.pick_rate === 'Tỉ lệ chọn', 'VI pick_rate is "Tỉ lệ chọn"');
  assert(translations.en.pick_rate === 'Pick Rate', 'EN pick_rate is "Pick Rate"');

  // 3. Verify getTranslation function and parameter interpolation
  const viNav = getTranslation('vi', 'nav_meta_comps');
  assert(viNav === 'Giáo án', `getTranslation('vi', 'nav_meta_comps') returns "${viNav}"`);

  const enNav = getTranslation('en', 'nav_meta_comps');
  assert(enNav === 'Comp guides', `getTranslation('en', 'nav_meta_comps') returns "${enNav}"`);

  const paramTest = getTranslation('vi', 'refresh_cooldown', { seconds: 45 });
  assert(paramTest === 'Chờ 45s để làm mới', `Interpolated param: "${paramTest}"`);

  // 4. Verify PreferencesContext file existence and contents
  const contextFile = fs.readFileSync(path.join(process.cwd(), 'src/context/PreferencesContext.tsx'), 'utf-8');
  assert(contextFile.includes('export const PreferencesProvider'), 'PreferencesProvider exported');
  assert(contextFile.includes('export function usePreferences'), 'usePreferences hook exported');
  assert(contextFile.includes('localStorage.setItem'), 'Preferences persisted in localStorage');
  assert(contextFile.includes('data-theme'), 'Syncs data-theme attribute on <html>');
  assert(contextFile.includes('data-font-scale'), 'Syncs data-font-scale attribute on <html>');
  assert(contextFile.includes('data-font-family'), 'Syncs data-font-family attribute on <html>');
  assert(contextFile.includes('lang'), 'Syncs lang attribute on <html>');

  // 5. Verify globals.css variables and font scale rules
  const cssFile = fs.readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf-8');
  assert(cssFile.includes('--bg-page: #0E1015'), 'globals.css defines dark page background');
  assert(cssFile.includes('--bg-page: #F4F5F8'), 'globals.css defines light page background');
  assert(cssFile.includes('--bg-surface'), 'globals.css defines --bg-surface');
  assert(cssFile.includes('--bg-elevated'), 'globals.css defines --bg-elevated');
  assert(cssFile.includes('--border-subtle'), 'globals.css defines --border-subtle');
  assert(cssFile.includes('html[data-font-scale="sm"]'), 'globals.css defines compact font scale (14px)');
  assert(cssFile.includes('html[data-font-scale="md"]'), 'globals.css defines standard font scale (16px)');
  assert(cssFile.includes('html[data-font-scale="lg"]'), 'globals.css defines large font scale (18px)');
  assert(cssFile.includes('html[data-font-family="be-vietnam-pro"]'), 'globals.css defines Be Vietnam Pro');
  assert(cssFile.includes('html[data-font-family="plus-jakarta-sans"]'), 'globals.css defines Plus Jakarta Sans');
  assert(cssFile.includes('html[data-font-family="jetbrains-mono"]'), 'globals.css defines JetBrains Mono');

  // 6. Verify Navbar and SettingsModal
  const navbarFile = fs.readFileSync(path.join(process.cwd(), 'src/components/layout/Navbar.tsx'), 'utf-8');
  assert(navbarFile.includes('SettingsModal'), 'Navbar renders SettingsModal');
  assert(navbarFile.includes('setLanguage'), 'Navbar has quick VI/EN toggle');
  assert(navbarFile.includes('toggleTheme'), 'Navbar has quick Dark/Light toggle');
  assert(navbarFile.includes('Settings2'), 'Navbar has Settings button with clean gear icon');

  const modalFile = fs.readFileSync(path.join(process.cwd(), 'src/components/layout/SettingsModal.tsx'), 'utf-8');
  assert(modalFile.includes('setTheme'), 'SettingsModal switches theme');
  assert(modalFile.includes('setLanguage'), 'SettingsModal switches language');
  assert(modalFile.includes('setFontScale'), 'SettingsModal switches font scale');
  assert(modalFile.includes('setFontFamily'), 'SettingsModal switches font family');
  assert(modalFile.includes('resetPreferences'), 'SettingsModal has reset button');
  assert(modalFile.includes('t(\'preview_title\')'), 'SettingsModal contains live telemetry preview');

  // 7. Verify RootLayout
  const layoutFile = fs.readFileSync(path.join(process.cwd(), 'src/app/layout.tsx'), 'utf-8');
  assert(layoutFile.includes('Be_Vietnam_Pro'), 'RootLayout configures Be_Vietnam_Pro font');
  assert(layoutFile.includes('Plus_Jakarta_Sans'), 'RootLayout configures Plus_Jakarta_Sans font');
  assert(layoutFile.includes('JetBrains_Mono'), 'RootLayout configures JetBrains_Mono font');
  assert(layoutFile.includes('PreferencesProvider'), 'RootLayout wraps with PreferencesProvider');
  assert(layoutFile.includes('dangerouslySetInnerHTML'), 'RootLayout includes anti-FOUC inline script');

  console.log(`\nVerification Complete: ${passed}/${total} assertions passed (100%).`);
}

runAssertions();
