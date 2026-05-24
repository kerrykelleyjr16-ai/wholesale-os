// Maps common County Records CSV headers → our leads schema field names
// County export formats vary by jurisdiction. Targets common Texas CAD / assessor headers.
// If your county uses different headers, use the Custom import with manual column mapping.
export const countyMap: Record<string, string> = {
  address: 'Situs Address',
  city: 'Situs City',
  state: 'Situs State',
  zip: 'Situs Zip',
  county: 'County Name',
  property_type: 'Property Classification',
  beds: 'Bedrooms',
  baths: 'Bathrooms',
  sqft: 'Living Area',
  year_built: 'Year Built',
  lot_size: 'Lot Area',
  owner_name: 'Owner Name',
  owner_phone: 'Mailing Phone',
}
