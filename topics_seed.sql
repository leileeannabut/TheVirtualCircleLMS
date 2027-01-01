-- The Agentic AI Suite launch price, ₱199 (stored in centavos). Set once, with the Suite itself: this line comes before the Suite is
-- added below, so on every later deploy it does nothing, and a price the Master Account changes or clears stays as they left it.
INSERT INTO prices (item, php, updated_by, updated_at)
SELECT 'topic:AGENTIC AI', 19900, 'launch price', datetime('now') WHERE NOT EXISTS (SELECT 1 FROM topics WHERE key = 'AGENTIC AI');
INSERT INTO topics (key, name, sort_order) VALUES
('VA FOUNDATIONS', 'VA Foundational Suite', 0),
('AGENTIC AI', 'Agentic AI Suite', 0),
('FREE UPSKILL PROGRAMS', 'Communication Mastery Suite', 0),
('STANDARD TRAINING', 'Legal VA Foundational Suite', 1),
('EA  PA TRAINING-OUTSOURCED MANP', 'EA / PA Suite - Outsourced Manpower', 2),
('CM TRAINING', 'Case Management Suite', 4),
('BUSINESS LAW', 'Business Law Suite', 7),
('ESTATE PLANNING', 'Estate Planning Suite', 8),
('FAMILY LAW', 'Family Law Suite', 9),
('HEALTH SUBRO', 'Health Subro Suite', 10),
('IMMIGRATION LAW', 'Immigration Law Suite', 11),
('INTELLECTUAL PROPERTY LAW', 'Intellectual Property Law Suite', 12),
('LIEN VERIFICATION', 'Lien Verification Suite', 13),
('LIEN NEGOTIATION', 'Lien Negotiator Suite', 13),
('SETTLEMENTS CLOSING', 'Closing Specialist Suite', 13),
('CLIENT INTERVIEW PREP', 'Client Matching Essentials', 0),
('SOCIAL MEDIA MANAGEMENT', 'Social Media Management Suite', 0),
('BOOKKEEPING', 'Bookkeeping Suite', 0),
('LEAD GENERATION OUTREACH', 'Lead Generation & Outreach Suite', 0),
('AUTOMATION UPSKILL', 'Zapier & Automation Suite', 0),
('WEBSITE MANAGEMENT', 'Website Management Suite', 0),
('CUSTOMER SUPPORT', 'Customer Support Suite', 0),
('ECOMMERCE', 'E-commerce Suite', 0),
('MEDICAL VA', 'Medical VA Suite', 0),
('RECRUITMENT AND HR', 'Recruitment & HR Suite', 0),
('WEB TECH TOOLS', 'Web & Tech Tools Suite', 0),
('REAL ESTATE VA', 'Real Estate VA Suite', 0),
('GRAPHIC DESIGN', 'Graphic Design with Canva Suite', 0),
('WORKERS COMPENSATION', 'Workers’ Compensation Suite', 0),
('INSURANCE VA', 'Insurance VA Suite', 0),
('CRIMINAL DEFENSE', 'Criminal Defense Suite', 0),
('PROPERTY MANAGEMENT', 'Property & Airbnb Management Suite', 0),
('PROJECT MANAGEMENT', 'Project Management Suite', 0),
('VIDEO EDITING', 'Video Editing Suite', 0),
('PODCAST MANAGEMENT', 'Podcast Management Suite', 0),
('EMPLOYMENT LAW', 'Employment Law Suite', 0),
('SOCIAL SECURITY DISABILITY', 'Social Security Disability Suite', 0),
('BANKRUPTCY', 'Bankruptcy Law Suite', 0),
('LEAN SIX SIGMA', 'Lean Six Sigma Suite', 0),
('SYSTEMS INTEGRATION', 'Business Systems Integrator Suite', 0),
('FUNNELS SEO GEO', 'Funnels, SEO & GEO Suite', 0),
('FLASH CARDS', 'Flash Cards', 0),
('LITIGATION', 'Litigation Suite', 14),
('MASS TORT', 'Mass Tort Suite', 15),
('MEDSUM AND DEMAND', 'Medsum & Demand Suite', 16),
('PROPERTY DAMAGE', 'Property Damage Claims Suite', 17),
('REAL ESTATE LAW', 'Real Estate Law Suite', 18),
('LEMON LAW', 'Lemon Law Suite', 0),
('HANDOUTS', 'Handouts', 19),
('TRAINING TOOLS AND RESOURCES', 'Training Tools and Resources', 20),
('OTHER RESOURCES', 'Other Resources', 21);
-- The Automation Suite's new name (only over its old one, so a name the Master Account gives it stays).
UPDATE topics SET name = 'Zapier & Automation Suite' WHERE key = 'AUTOMATION UPSKILL' AND name = 'Automation Upskill Suite';
-- The first prices (in centavos): ₱299 for every paid Suite that has lessons, ₱5,999 for the Full Suite. Set once: the marker below makes
-- every later deploy skip this, so prices changed or cleared in Financials stay. A Suite with no lessons yet gets no price (it cannot be sold empty).
INSERT INTO prices (item, php, updated_by, updated_at)
SELECT column1, column2, 'first prices', datetime('now') FROM (VALUES
('topic:STANDARD TRAINING', 29900),
('topic:EA  PA TRAINING-OUTSOURCED MANP', 29900),
('topic:CM TRAINING', 29900),
('topic:BUSINESS LAW', 29900),
('topic:ESTATE PLANNING', 29900),
('topic:FAMILY LAW', 29900),
('topic:HEALTH SUBRO', 29900),
('topic:IMMIGRATION LAW', 29900),
('topic:INTELLECTUAL PROPERTY LAW', 29900),
('topic:LIEN VERIFICATION', 29900),
('topic:LIEN NEGOTIATION', 29900),
('topic:SETTLEMENTS CLOSING', 29900),
('topic:LITIGATION', 29900),
('topic:MASS TORT', 29900),
('topic:MEDSUM AND DEMAND', 29900),
('suite', 599900)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_1');
-- The Full Suite sale: 50% off through February 28, 2027 (Manila), then the regular price by itself (functions/_sales.js). Also set once.
INSERT INTO payment_settings (key, value, updated_by, updated_at)
SELECT 'sale:suite', '{"pct":50,"until":"2027-03-01T00:00:00+08:00"}', 'first prices', datetime('now') WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_1');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_1', 'done', 'deploy', datetime('now'));
-- The eight Suites that got their lessons later: ₱399 each, from the deploy that brings the lessons. Set once, the same way, and never over
-- a price already set in Financials.
INSERT INTO prices (item, php, updated_by, updated_at)
SELECT column1, column2, 'first prices', datetime('now') FROM (VALUES
('topic:BOOKKEEPING', 39900),
('topic:SOCIAL MEDIA MANAGEMENT', 39900),
('topic:WEBSITE MANAGEMENT', 39900),
('topic:AUTOMATION UPSKILL', 39900),
('topic:LEAD GENERATION OUTREACH', 39900),
('topic:CLIENT INTERVIEW PREP', 39900),
('topic:PROPERTY DAMAGE', 39900),
('topic:REAL ESTATE LAW', 39900)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_2');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_2', 'done', 'deploy', datetime('now'));
-- Customer Support, E-commerce and Medical VA: ₱399 each, set once in the same way.
INSERT INTO prices (item, php, updated_by, updated_at)
SELECT column1, column2, 'first prices', datetime('now') FROM (VALUES
('topic:CUSTOMER SUPPORT', 39900),
('topic:ECOMMERCE', 39900),
('topic:MEDICAL VA', 39900)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_3');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_3', 'done', 'deploy', datetime('now'));
-- Lemon Law: ₱399 or $7, set once in the same way.
INSERT INTO prices (item, php, usd, updated_by, updated_at)
SELECT 'topic:LEMON LAW', 39900, 700, 'first prices', datetime('now') WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_4');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_4', 'done', 'deploy', datetime('now'));
-- Recruitment & HR: ₱399 or $7, set once in the same way.
INSERT INTO prices (item, php, usd, updated_by, updated_at)
SELECT 'topic:RECRUITMENT AND HR', 39900, 700, 'first prices', datetime('now') WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_5');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_5', 'done', 'deploy', datetime('now'));
-- Lean Six Sigma, Business Systems Integrator, and Funnels, SEO & GEO: ₱499 or $9 each, and Zapier & Automation goes from ₱399 to ₱499 with
-- its three new lessons. All set once in the same way, so a later change in Financials stays.
UPDATE prices SET php = 49900, updated_by = 'new lessons', updated_at = datetime('now') WHERE item = 'topic:AUTOMATION UPSKILL'
AND NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_6');
INSERT INTO prices (item, php, usd, updated_by, updated_at)
SELECT column1, column2, column3, 'first prices', datetime('now') FROM (VALUES
('topic:LEAN SIX SIGMA', 49900, 900),
('topic:SYSTEMS INTEGRATION', 49900, 900),
('topic:FUNNELS SEO GEO', 49900, 900)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_6');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_6', 'done', 'deploy', datetime('now'));
-- Web & Tech Tools Suite: ₱399 or $7, set once in the same way.
INSERT INTO prices (item, php, usd, updated_by, updated_at)
SELECT column1, column2, column3, 'first prices', datetime('now') FROM (VALUES
('topic:WEB TECH TOOLS', 39900, 700)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_7');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_7', 'done', 'deploy', datetime('now'));
-- Real Estate VA Suite, Graphic Design with Canva Suite: ₱399 or $7, set once in the same way.
INSERT INTO prices (item, php, usd, updated_by, updated_at)
SELECT column1, column2, column3, 'first prices', datetime('now') FROM (VALUES
('topic:REAL ESTATE VA', 39900, 700),
('topic:GRAPHIC DESIGN', 39900, 700)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_8');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_8', 'done', 'deploy', datetime('now'));
-- Workers’ Compensation Suite, Insurance VA Suite, Criminal Defense Suite: ₱399 or $7, set once in the same way.
INSERT INTO prices (item, php, usd, updated_by, updated_at)
SELECT column1, column2, column3, 'first prices', datetime('now') FROM (VALUES
('topic:WORKERS COMPENSATION', 39900, 700),
('topic:INSURANCE VA', 39900, 700),
('topic:CRIMINAL DEFENSE', 39900, 700)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_9');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_9', 'done', 'deploy', datetime('now'));
-- Property & Airbnb Management Suite, Project Management Suite, Video Editing Suite, Podcast Management Suite, Employment Law Suite, Social Security Disability Suite, Bankruptcy Law Suite: ₱399 or $7, set once in the same way.
INSERT INTO prices (item, php, usd, updated_by, updated_at)
SELECT column1, column2, column3, 'first prices', datetime('now') FROM (VALUES
('topic:PROPERTY MANAGEMENT', 39900, 700),
('topic:PROJECT MANAGEMENT', 39900, 700),
('topic:VIDEO EDITING', 39900, 700),
('topic:PODCAST MANAGEMENT', 39900, 700),
('topic:EMPLOYMENT LAW', 39900, 700),
('topic:SOCIAL SECURITY DISABILITY', 39900, 700),
('topic:BANKRUPTCY', 39900, 700)) WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key = 'seed_prices_10');
INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES ('seed_prices_10', 'done', 'deploy', datetime('now'));
