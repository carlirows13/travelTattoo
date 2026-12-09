-- ============================================================================
-- TravelTattoo Initial Seed Data
-- Run after 001_initial_schema.sql. Safe to re-run (idempotent upserts).
-- ============================================================================

-- 1. Seed Initial Admin User
insert into public.admin_users (email, role)
values ('carlirows@gmail.com', 'owner')
on conflict (email) do nothing;

-- 2. Seed Studio Settings
insert into public.studio_settings (key, value)
values
  ('min_lead_days', '14'::jsonb),
  ('max_daily_studio_bookings', '4'::jsonb),
  ('max_daily_artist_bookings', '1'::jsonb),
  ('deposit_percentage', '25'::jsonb),
  ('usd_to_cop_rate', '4150'::jsonb),
  ('consultation_hours_cot', '{"days": [0, 1, 2, 3, 4, 5, 6], "start": "09:00", "end": "19:00"}'::jsonb),
  ('consultation_duration_minutes', '30'::jsonb),
  ('default_meeting_url', '"https://meet.google.com/traveltattoo-consult"'::jsonb)
on conflict (key) do nothing;

-- 3. Seed 10 Resident Artists (led by Cinturia)
insert into public.artists (
  name,
  slug,
  role_title,
  bio,
  styles,
  awards,
  avatar_url,
  portfolio_urls,
  is_owner,
  is_active,
  daily_available,
  max_daily_bookings,
  display_order
)
values
  (
    'Cinturia',
    'cinturia',
    'Founder & Master Realism Director',
    'Founder of TravelTattoo''s flagship multi-story Bogotá studio. Internationally recognized for monumental black-and-grey realism and sculptural contrast, Cinturia has earned top honors across major United States tattoo conventions before building Bogotá''s premier destination studio for North American collectors.',
    array['Realism', 'Black & Grey', 'Color Realism'],
    array['1st Place Best of Show — Empire State Tattoo Expo (USA)', 'Best Large Black & Grey — Villain Arts Miami (USA)', 'Best Portrait — Golden State Tattoo Expo (USA)'],
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1590246814883-57c511e76523?auto=format&fit=crop&w=1000&q=80'
    ],
    true,
    true,
    true,
    1,
    1
  ),
  (
    'Mateo Vargas',
    'mateo-vargas',
    'Senior Realism & Surrealism Specialist',
    'Trained in classical chiaroscuro portraiture and multi-session sleeve architecture, Mateo delivers seamless tonal gradients and enduring contrast built to age cleanly over decades.',
    array['Realism', 'Black & Grey'],
    array['Best Realism — Bogotá Tattoo Festival', '2nd Place Black & Grey — Chicago Tattoo Arts Convention'],
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1565058379802-bbe93b2f703a?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    2
  ),
  (
    'Valeria Rojas',
    'valeria-rojas',
    'Fine Line & Botanical Micro-Realism Artist',
    'Known for whisper-thin single-needle precision, architectural florals, and museum-grade miniature compositions tailored to natural body flow.',
    array['Fine Line', 'Micro-Realism'],
    array['Best Fine Line — Medellín Ink Expo', 'Featured Artist — Inked Latin America'],
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1590246814883-57c511e76523?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    3
  ),
  (
    'Santiago Cruz',
    'santiago-cruz',
    'Heavy Blackwork & Sacred Geometry Lead',
    'Specializing in bold negative-space blackwork, engraving-inspired textures, and cohesive geometric armor across full arms, backs, and legs.',
    array['Blackwork', 'Ornamental'],
    array['Best Blackwork — Colombia Tattoo Convention', 'Guest Master — Austin Tattoo Invitational'],
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1565058379802-bbe93b2f703a?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    4
  ),
  (
    'Camila Mendoza',
    'camila-mendoza',
    'Neo-Traditional & Illustrative Color Artist',
    'Combines bold sculptural lineweights with jewel-toned botanical and mythological storytelling that pops vibrantly across all skin tones.',
    array['Neo-Traditional', 'Color Realism'],
    array['1st Place Neo-Traditional — Bogotá Ink Week', 'Best Color Piece — Toronto Tattoo Show'],
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    5
  ),
  (
    'Kenji Morales',
    'kenji-morales',
    'Irezumi & Modern Japanese Specialist',
    'Devoted to traditional Japanese composition rules—dynamic wind bars, koi, dragons, and full-body flow—executed with modern sterile rotary precision.',
    array['Japanese', 'Blackwork'],
    array['Best Oriental Sleeve — Latin Ink Awards', '2nd Place Large Color — Pacific Northwest Expo'],
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1590246814883-57c511e76523?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    6
  ),
  (
    'Diego Salazar',
    'diego-salazar',
    'American Traditional & Old School Craftsman',
    'Timeless heavy outlines, saturated vintage palettes, and iconic heritage flash reworked into bold custom collector pieces.',
    array['Old School', 'Neo-Traditional'],
    array['Best Traditional — Cali Tattoo Fest', 'Judge''s Choice Old School — Dallas Expo'],
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1565058379802-bbe93b2f703a?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    7
  ),
  (
    'Lucia Herrera',
    'lucia-herrera',
    'Color Realism & Pop-Art Portrait Specialist',
    'Mastery of opaque color layering and luminous highlights for hyper-vivid wildlife, cinema portraits, and chromatic compositions.',
    array['Color Realism', 'Realism'],
    array['1st Place Color Portrait — Miami Tattoo Arts', 'Best of Day — Bogotá Ink Week'],
    'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1590246814883-57c511e76523?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    8
  ),
  (
    'Andres Castillo',
    'andres-castillo',
    'Chicano Lettering & Black & Grey Narrative Artist',
    'Fluid custom calligraphy, religious and cultural iconography, and silky smooth grey-wash shading tailored for high-impact sleeves.',
    array['Chicano / Black & Grey', 'Realism'],
    array['Best Chicano Piece — Los Angeles Ink Convention', '1st Place Lettering — Bogotá Tattoo Expo'],
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1565058379802-bbe93b2f703a?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    9
  ),
  (
    'Sofia Duque',
    'sofia-duque',
    'Ornamental Mandala & Dotwork Architect',
    'Symmetrical ornamental filigree, fine dotwork gradients, and anatomical jewelry placement designed to move gracefully with the body.',
    array['Ornamental', 'Fine Line', 'Blackwork'],
    array['Best Ornamental — Medellín Tattoo Fest', 'Featured Geometric Artist — Tattoo Life'],
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80',
    array[
      'https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1590246814883-57c511e76523?auto=format&fit=crop&w=1000&q=80'
    ],
    false,
    true,
    true,
    1,
    10
  )
on conflict (slug) do nothing;

-- 4. Seed 3 Weekend Packages (Placeholder USD Prices editable in Admin Panel)
insert into public.packages (
  name,
  slug,
  tagline,
  description,
  price_usd,
  nights,
  session_scope,
  inclusions,
  is_featured,
  is_active,
  display_order
)
values
  (
    'Weekend Ink',
    'weekend-ink',
    'Curated single-day custom session & 3-night boutique Bogotá escape',
    'Designed for collectors seeking a statement custom piece in a seamless long weekend. Your tattoo session is anchored first, with recovery-conscious Bogotá experiences arranged around your healing.',
    2200.00,
    3,
    '1 Full-Day Custom Session (up to 7 hours)',
    array[
      '1 full-day custom tattoo session with a matched TravelTattoo resident specialist',
      '3 nights in a vetted Chapinero / Zona G boutique hotel (breakfast included)',
      'Private VIP airport pickup & drop-off at El Dorado International (BOG)',
      'Medical-grade second-skin & premium botanical aftercare kit',
      'Curated healing-aware Bogotá highlights: La Candelaria walk & specialty coffee tasting',
      'Bilingual studio concierge from arrival through departure (round-trip flights excluded)'
    ],
    false,
    true,
    1
  ),
  (
    'Bogotá Signature',
    'bogota-signature',
    'Extended custom session, 4-night boutique stay & curated cultural itinerary',
    'Our most popular experience for half-sleeves, chest/back panels, and high-detail realism. Balances intensive studio artistry with relaxed Andean hospitality.',
    2800.00,
    4,
    'Extended / Multi-Session Custom Piece (up to 2 consecutive studio days)',
    array[
      'Extended or 2-day custom tattoo session with a senior award-winning resident artist',
      '4 nights in a luxury Zona T / Parque 93 boutique hotel suite',
      'Private chauffeur airport transfers & studio-to-hotel rides on tattoo days',
      'Medical-grade aftercare & recovery kit + post-session check-in',
      'Curated healing-friendly itinerary: Monserrate summit cable car, coffee farm/roastery tasting & top Bogotá dining reservation',
      'Dedicated bilingual travel & studio coordinator (round-trip flights excluded)'
    ],
    true,
    true,
    2
  ),
  (
    'VIP Master Session',
    'vip-master-session',
    'Priority multi-day work with Founder Cinturia or Senior Master Artist',
    'Reserved for serious collectors commissioning flagship realism or large-scale masterworks. Priority private suite access in our multi-story Bogotá studio with white-glove hospitality.',
    3800.00,
    5,
    'Priority Multi-Day Master Session with Cinturia or Senior Master Artist',
    array[
      'Priority multi-day custom tattoo sessions with Founder Cinturia (or designated Master Artist)',
      '5 nights in a five-star luxury boutique suite in Bogotá''s premier district',
      'Full-weekend private chauffeur service (airport, studio & curated outings)',
      'VIP studio suite access with curated refreshments & luxury recovery aftercare pack',
      'Private guided Bogotá gastronomy & cultural tour scheduled strictly around tattoo healing',
      'Priority virtual design prep & lifetime studio touch-up guarantee (round-trip flights excluded)'
    ],
    false,
    true,
    3
  )
on conflict (slug) do nothing;

-- 5. Seed Pain Management Add-Ons (Placeholder USD Prices editable in Admin Panel)
insert into public.addons (
  name,
  slug,
  category,
  description,
  medical_disclaimer,
  price_usd,
  is_active,
  display_order
)
values
  (
    'Medical-Grade Topical Numbing Protocol',
    'topical-numbing-protocol',
    'pain_management',
    'Multi-stage pharmaceutical-grade topical anesthetic protocol applied under sterile studio supervision prior to linework and throughout shading phases to significantly dull surface sensitivity.',
    'Subject to allergy and skin-sensitivity screening prior to application. Not recommended for clients with documented lidocaine/amide anesthetic allergies.',
    120.00,
    true,
    1
  ),
  (
    'The Pain Pump (IV Analgesia & Anti-Inflammatory Drip)',
    'the-pain-pump-iv',
    'pain_management',
    'Targeted anti-inflammatory medication, hydration electrolytes, and clinical pain relievers administered intravenously by a licensed healthcare professional to maximize comfort and reduce swelling during intensive multi-hour sessions.',
    'Mandatory Medical Notice: IV pain management is an optional add-on subject to pre-session medical screening, vitals check, and formal approval by the attending licensed healthcare professional. Clients must disclose all medications, allergies, and medical conditions accurately.',
    450.00,
    true,
    2
  )
on conflict (slug) do nothing;
