import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function loadSource(path, dependencies = {}) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
    fileName: path,
  });
  const module = { exports: {} };
  vm.runInNewContext(
    outputText,
    {
      exports: module.exports,
      module,
      Date,
      require(name) {
        assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);
        return dependencies[name];
      },
    },
    { filename: path }
  );
  return module.exports;
}

const plain = (val) => JSON.parse(JSON.stringify(val));

const subscription = loadSource('src/lib/subscription.ts');
const landingPricing = loadSource('src/lib/landingPricing.ts', {
  '@/lib/subscription': subscription,
});

const livePeriods = [
  { id: 'monthly', label: 'Monthly', months: 1, amount: 1500, currency: 'LKR', active: true },
  { id: 'yearly', label: 'Yearly', months: 12, amount: 15000, currency: 'LKR', active: true },
];

test('landing pricing adapter produces unified Free, Plus, and Business plans from verified limits', () => {
  const monthlyModel = landingPricing.buildLandingPricingModel(livePeriods, 'monthly', 'ready');
  assert.equal(monthlyModel.plans.length, 3);
  assert.deepEqual(
    plain(monthlyModel.plans.map((p) => p.id)),
    ['free', 'plus', 'business']
  );

  const free = monthlyModel.plans[0];
  const plus = monthlyModel.plans[1];
  const business = monthlyModel.plans[2];

  assert.equal(free.priceText, 'LKR 0');
  assert.match(free.limitsSummary, /10 dishes, 2 categories/);
  assert.equal(plus.priceText, 'LKR 1,500');
  assert.match(plus.limitsSummary, /100 dishes, 20 categories/);
  assert.equal(business.priceText, 'Custom');
  assert.equal(business.ctaLabel, 'Contact sales');

  // Comparison table uses the exact same verified limits
  const itemRow = monthlyModel.comparisonRows.find((r) => r.feature === 'Food items');
  const categoryRow = monthlyModel.comparisonRows.find((r) => r.feature === 'Categories');
  assert.equal(itemRow?.free, '10');
  assert.equal(itemRow?.plus, '100');
  assert.equal(categoryRow?.free, '2');
  assert.equal(categoryRow?.plus, '20');
});

test('landing pricing adapter computes annual monthly equivalent and savings only when billing data confirms them', () => {
  const yearlyModel = landingPricing.buildLandingPricingModel(livePeriods, 'yearly', 'ready');
  const plus = yearlyModel.plans.find((p) => p.id === 'plus');
  assert.equal(plus?.priceText, 'LKR 1,250');
  assert.match(plus?.billingNote || '', /Billed LKR 15,000 per year/);
  assert.match(plus?.billingNote || '', /save LKR 3,000 \(16\.7%\)/);
  assert.equal(yearlyModel.hasConfirmedAnnualSavings, true);

  const failedModel = landingPricing.buildLandingPricingModel([], 'yearly', 'error');
  const failedPlus = failedModel.plans.find((p) => p.id === 'plus');
  assert.equal(failedPlus?.priceText, 'Unavailable');
  assert.equal(failedModel.hasConfirmedAnnualSavings, false);
  assert.equal(failedModel.pricingUnavailable, true);
});

test('landing page renders the original sections in order, with everything under the hero lazy-loaded', () => {
  const landingPageSource = readFileSync(new URL('../src/pages/LandingPage.tsx', import.meta.url), 'utf8');
  assert.ok(landingPageSource.includes('<HeroSection headline={heroHeadline} />'), 'Hero renders eagerly and takes the SEO headline');
  assert.ok(landingPageSource.includes("import('@/components/landing/BelowTheFold')"), 'Sections under the hero load as their own chunk');
  for (const section of ['ProblemSolutionSection', 'FeaturesSection', 'PricingSection', 'FAQSection']) {
    assert.ok(!landingPageSource.includes(`import { ${section} }`), `${section} must not be imported eagerly by LandingPage`);
  }

  const belowSource = readFileSync(new URL('../src/components/landing/BelowTheFold.tsx', import.meta.url), 'utf8');
  const expectedOrder = [
    '<ProblemSolutionSection />',
    '<FeaturesSection />',
    '<UseCasesSection />',
    '<HowItWorksSection />',
    '<QRShowcaseSection />',
    '<AnalyticsSection />',
    '<PricingSection />',
    '<FAQSection />',
    '<FinalCTASection />',
  ];
  let lastIndex = -1;
  for (const tag of expectedOrder) {
    const idx = belowSource.indexOf(tag);
    assert.ok(idx > lastIndex, `Expected ${tag} in order`);
    lastIndex = idx;
  }

  const contactSource = readFileSync(new URL('../src/lib/contact.ts', import.meta.url), 'utf8');
  assert.ok(contactSource.includes('VITE_WHATSAPP_NUMBER'));
  assert.ok(!contactSource.includes('bank_transfer_settings'));
});

test('landing page stays light: no framer-motion, no iframes, only optimized images', () => {
  const landingFiles = [
    'src/pages/LandingPage.tsx',
    'src/components/landing/BelowTheFold.tsx',
    'src/components/landing/Navbar.tsx',
    'src/components/landing/HeroSection.tsx',
    'src/components/landing/ProblemSolutionSection.tsx',
    'src/components/landing/FeaturesSection.tsx',
    'src/components/landing/UseCasesSection.tsx',
    'src/components/landing/HowItWorksSection.tsx',
    'src/components/landing/QRShowcaseSection.tsx',
    'src/components/landing/AnalyticsSection.tsx',
    'src/components/landing/PricingSection.tsx',
    'src/components/landing/FAQSection.tsx',
    'src/components/landing/FinalCTASection.tsx',
    'src/components/landing/Footer.tsx',
  ];
  for (const file of landingFiles) {
    const content = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.ok(!content.includes("from 'framer-motion'"), `${file} must not import framer-motion`);
    assert.ok(!content.includes('<iframe'), `${file} must not embed an iframe`);
    assert.ok(!/["'](\/[^"']*\.(png|jpe?g))["']/i.test(content), `${file} must use the optimized WebP images in /Landing/opt`);
    for (const [, src] of content.matchAll(/["'](\/Landing\/opt\/[^"']+)["']/g)) {
      assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), `${file} points at missing image ${src}`);
    }
  }

  const heroSource = readFileSync(new URL('../src/components/landing/HeroSection.tsx', import.meta.url), 'utf8');
  assert.ok(!heroSource.includes('View Demo') && !heroSource.includes('Try Live Demo'), 'Hero has no demo block');
});
