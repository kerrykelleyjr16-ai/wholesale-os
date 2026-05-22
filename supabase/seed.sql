-- ============================================================
-- SEED DATA: 5 DFW Buyers + 20 DFW Leads
-- ============================================================

-- BUYERS
insert into buyers (
  name, company, phone, email, source, notes, active,
  target_markets, property_types,
  min_price, max_price, condition_max,
  min_beds, min_baths, strategy,
  target_margin, target_roi, cap_rate, max_rehab,
  financing, proof_of_funds
) values

-- 1. Marcus Webb — flip investor, South Dallas
(
  'Marcus Webb', 'Webb Capital Investments', '(214) 882-3301', 'marcus@webbcapital.com',
  'Direct outreach', 'Fast closer, cash. Prefers South Dallas. Has done 30+ flips in DFW.',
  true,
  ARRAY['75208','75203','75224','75211','75212'],
  ARRAY['SFR','duplex'],
  60000, 180000, 'moderate',
  3, 1, 'flip',
  0.70, null, null, 60000,
  'Cash', 'POF on file'
),

-- 2. Sandra Hill — rental / BRRRR, Southeast Dallas
(
  'Sandra Hill', 'Hill Property Group', '(214) 553-7740', 'sandra@hillpropgroup.com',
  'Referral', 'Long-term hold investor. Targets high-rent-to-value zip codes. BRRRR strategy.',
  true,
  ARRAY['75216','75241','75232','75237'],
  ARRAY['SFR','small multifamily'],
  50000, 150000, 'moderate',
  3, 1, 'BRRRR',
  0.75, 0.12, 0.08, 50000,
  'Cash/Hard Money', 'Bank statement on file'
),

-- 3. DeShawn Carter — flip + buy-hold, East Dallas / Mesquite / Garland
(
  'DeShawn Carter', null, '(469) 312-0082', 'deshawn.carter@gmail.com',
  'Buyers list import', 'Active buyer in East Dallas markets. Does both flips and holds depending on deal.',
  true,
  ARRAY['75150','75149','75043','75041','75040'],
  ARRAY['SFR'],
  70000, 220000, 'heavy',
  2, 1, 'flip',
  0.72, 0.15, null, 75000,
  'Cash', null
),

-- 4. Rodriguez Capital LLC — rental, Arlington
(
  'Luis Rodriguez', 'Rodriguez Capital LLC', '(817) 445-2210', 'luis@rodriguezcp.com',
  'REIA meeting', 'Arlington-focused rental buyer. High cap rate requirement. Will do light rehab.',
  true,
  ARRAY['76001','76010','76011','76012','76013'],
  ARRAY['SFR','duplex','triplex'],
  60000, 190000, 'light',
  2, 1, 'rental',
  0.75, 0.10, 0.09, 30000,
  'Portfolio loan', 'Lender approval letter on file'
),

-- 5. Tyler Thompson — flip, Grand Prairie / Irving
(
  'Tyler Thompson', 'T2 Acquisitions', '(972) 667-8830', 'tyler@t2acq.com',
  'Cold outreach', 'Aggressive buyer in Grand Prairie and Irving. Will take heavy rehab at right price.',
  true,
  ARRAY['75051','75052','75061','75062','75063'],
  ARRAY['SFR'],
  50000, 170000, 'heavy',
  2, 1, 'flip',
  0.68, 0.18, null, 90000,
  'Cash', 'POF emailed'
);


-- LEADS (20 DFW properties in various stages)
insert into leads (
  address, city, state, zip, county,
  property_type, beds, baths, sqft, year_built,
  source, owner_name, owner_phone, owner_email,
  skip_trace_status, motivation_signals, stage
) values

-- Stage: New
(
  '3412 Bonnie View Rd', 'Dallas', 'TX', '75216', 'Dallas',
  'SFR', 3, 1, 1180, 1962,
  'PropStream', 'James Watkins', null, null,
  'pending', ARRAY['absentee','tax_delinquent'], 'New'
),
(
  '1028 Chalk Hill Rd', 'Dallas', 'TX', '75211', 'Dallas',
  'SFR', 3, 2, 1350, 1958,
  'PropStream', 'Dorothy Reeves', null, null,
  'pending', ARRAY['vacant','absentee'], 'New'
),
(
  '4820 Scyene Rd', 'Dallas', 'TX', '75227', 'Dallas',
  'SFR', 4, 2, 1620, 1970,
  'County Records', 'Harold Simmons', null, null,
  'pending', ARRAY['pre_foreclosure'], 'New'
),
(
  '617 E Danieldale Rd', 'Duncanville', 'TX', '75116', 'Dallas',
  'SFR', 3, 1, 1100, 1965,
  'BatchLeads', 'Evelyn Porter', null, null,
  'pending', ARRAY['inherited','vacant'], 'New'
),

-- Stage: Skip Traced
(
  '2209 Peabody Ave', 'Dallas', 'TX', '75203', 'Dallas',
  'SFR', 2, 1, 980, 1948,
  'PropStream', 'Curtis Brown', '(214) 441-9023', 'cbrown48@yahoo.com',
  'done', ARRAY['absentee','tired_landlord'], 'Skip Traced'
),
(
  '908 Trestle Glen Rd', 'Mesquite', 'TX', '75150', 'Dallas',
  'SFR', 3, 2, 1400, 1978,
  'BatchLeads', 'Glenda Morrison', '(972) 388-5511', null,
  'done', ARRAY['tax_delinquent'], 'Skip Traced'
),
(
  '1734 Rugged Dr', 'Dallas', 'TX', '75224', 'Dallas',
  'SFR', 3, 1, 1150, 1960,
  'PropStream', 'Bobby Dean', '(214) 773-0042', 'bdean@gmail.com',
  'done', ARRAY['pre_foreclosure','absentee'], 'Skip Traced'
),

-- Stage: Contacted
(
  '5609 Birchbrook Dr', 'Dallas', 'TX', '75227', 'Dallas',
  'SFR', 3, 2, 1280, 1972,
  'County Records', 'Patricia Nguyen', '(214) 558-4490', 'pnguyen72@aol.com',
  'done', ARRAY['vacant'], 'Contacted'
),
(
  '3308 Bernal Dr', 'Dallas', 'TX', '75212', 'Dallas',
  'SFR', 3, 1, 1050, 1955,
  'PropStream', 'Antonio Vega', '(214) 320-7785', null,
  'done', ARRAY['absentee','tax_delinquent'], 'Contacted'
),
(
  '406 Kennedale Sublett Rd', 'Kennedale', 'TX', '76060', 'Tarrant',
  'SFR', 4, 2, 1750, 1980,
  'BatchLeads', 'Sharon Ellis', '(817) 449-2200', 'sharonellis@outlook.com',
  'done', ARRAY['inherited'], 'Contacted'
),

-- Stage: Responded
(
  '2814 Fordham Rd', 'Dallas', 'TX', '75216', 'Dallas',
  'SFR', 3, 1, 1120, 1961,
  'PropStream', 'Raymond Tucker', '(214) 992-6633', 'rtucker@hotmail.com',
  'done', ARRAY['tired_landlord','absentee'], 'Responded'
),
(
  '1120 Greenspan Ave', 'Garland', 'TX', '75040', 'Dallas',
  'SFR', 3, 2, 1390, 1975,
  'BatchLeads', 'Anita Washington', '(972) 864-3310', null,
  'done', ARRAY['pre_foreclosure'], 'Responded'
),

-- Stage: Qualified
(
  '817 Marsalis Ave', 'Dallas', 'TX', '75203', 'Dallas',
  'SFR', 3, 1, 1020, 1952,
  'PropStream', 'Willie James', '(214) 227-8841', 'wjames@gmail.com',
  'done', ARRAY['absentee','vacant','tax_delinquent'], 'Qualified'
),
(
  '3921 Brannon Ave', 'Dallas', 'TX', '75241', 'Dallas',
  'SFR', 4, 2, 1550, 1968,
  'County Records', 'Lorraine Henderson', '(214) 881-0022', 'lhenderson68@yahoo.com',
  'done', ARRAY['inherited','tired_landlord'], 'Qualified'
),
(
  '2440 Michigan Ave', 'Arlington', 'TX', '76013', 'Tarrant',
  'SFR', 3, 2, 1310, 1971,
  'BatchLeads', 'Frank Espinoza', '(817) 503-7761', 'frank.espinoza@gmail.com',
  'done', ARRAY['absentee'], 'Qualified'
),
(
  '605 N Hampton Rd', 'Grand Prairie', 'TX', '75051', 'Dallas',
  'SFR', 3, 1, 1180, 1964,
  'PropStream', 'Debra Collins', '(972) 237-5540', null,
  'done', ARRAY['pre_foreclosure','vacant'], 'Qualified'
),
(
  '1832 Ridgecrest Dr', 'Mesquite', 'TX', '75149', 'Dallas',
  'SFR', 4, 2, 1680, 1983,
  'BatchLeads', 'Marcus Powell', '(972) 613-4490', 'mpowell83@icloud.com',
  'done', ARRAY['absentee','tired_landlord'], 'Qualified'
),
(
  '420 Bardin Rd', 'Grand Prairie', 'TX', '75052', 'Dallas',
  'SFR', 3, 2, 1420, 1988,
  'County Records', 'Tamara Scott', '(972) 602-1137', 'tscott@outlook.com',
  'done', ARRAY['inherited'], 'Qualified'
),
(
  '3105 Haverford Rd', 'Irving', 'TX', '75061', 'Dallas',
  'SFR', 3, 1, 1090, 1959,
  'PropStream', 'Earl Mitchell', '(972) 790-3322', null,
  'done', ARRAY['tax_delinquent','absentee'], 'Qualified'
),
(
  '1404 S Fielder Rd', 'Arlington', 'TX', '76010', 'Tarrant',
  'SFR', 3, 2, 1360, 1976,
  'BatchLeads', 'Rhonda Castillo', '(817) 461-9988', 'rhonda.c@gmail.com',
  'done', ARRAY['pre_foreclosure','vacant'], 'Qualified'
);
