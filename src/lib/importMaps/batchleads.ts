// Maps BatchLeads CSV headers → our leads schema field names
export const batchleadsMap: Record<string, string> = {
  address: 'Street Address',
  city: 'City',
  state: 'State',
  zip: 'Zip Code',
  county: 'County',
  property_type: 'Property Type',
  beds: 'Bedrooms',
  baths: 'Bathrooms',
  sqft: 'Square Footage',
  year_built: 'Year Built',
  lot_size: 'Lot Size (Sq Ft)',
  owner_name: 'Owner Name',
  owner_phone: 'Owner Phone',
  owner_email: 'Owner Email',
}
