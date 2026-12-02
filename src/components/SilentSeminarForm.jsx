import { useState, useCallback, useEffect, useMemo } from 'react'
import styles from './SilentSeminarForm.module.css'

// ─── Sub-components ────────────────────────────────────────────────────────

function ForwardIcon() {
  return (
    <svg className={styles.forwardIcon} viewBox="0 0 38 38" fill="none" aria-hidden="true">
      <rect x="8" y="8" width="16" height="16" rx="0.5" transform="rotate(45 16 16)" fill="#C41E3A"/>
      <rect x="20" y="3" width="9" height="9" rx="0.3" transform="rotate(45 24.5 7.5)" fill="#0075BF"/>
      <rect x="22" y="18" width="8" height="8" rx="0.3" transform="rotate(45 26 22)" fill="#00B5C8"/>
      <rect x="14" y="24" width="7" height="7" rx="0.3" transform="rotate(45 17.5 27.5)" fill="#F47920"/>
      <rect x="5" y="18" width="6" height="6" rx="0.3" transform="rotate(45 8 21)" fill="#8DC63F"/>
      <rect x="3" y="9" width="5" height="5" rx="0.3" transform="rotate(45 5.5 11.5)" fill="#7B2D8B"/>
      <rect x="23" y="8" width="5" height="5" rx="0.3" transform="rotate(45 25.5 10.5)" fill="#0075BF" opacity="0.6"/>
    </svg>
  )
}

function HeaderPixels() {
  return (
    <div className={styles.headerPixels} aria-hidden="true">
      <svg viewBox="0 0 180 68" fill="none">
        <rect x="128" y="11" width="24" height="24" transform="rotate(45 140 23)" fill="#DA006A" opacity="0.85"/>
        <rect x="105" y="19" width="17" height="17" transform="rotate(45 113 27)" fill="#7B2D8B" opacity="0.65"/>
        <rect x="148" y="30" width="15" height="15" transform="rotate(45 155 37)" fill="#00B5C8" opacity="0.75"/>
        <rect x="94" y="33" width="11" height="11" transform="rotate(45 99 38)" fill="#0075BF" opacity="0.45"/>
        <rect x="160" y="12" width="9" height="9" transform="rotate(45 164 16)" fill="#F47920" opacity="0.55"/>
        <rect x="120" y="42" width="8" height="8" transform="rotate(45 124 46)" fill="#8DC63F" opacity="0.5"/>
        <rect x="85" y="9" width="8" height="8" transform="rotate(45 89 13)" fill="#DA006A" opacity="0.3"/>
        <rect x="164" y="46" width="7" height="7" transform="rotate(45 167 49)" fill="#00B5C8" opacity="0.35"/>
      </svg>
    </div>
  )
}

function SectionHeading({ label }) {
  return (
    <div className={styles.sectionHeading}>
      <div className={styles.sectionDiamond} />
      <h2 className={styles.sectionLabel}>{label}</h2>
    </div>
  )
}

function FieldError({ message, show }) {
  if (!show) return null
  return <p className={styles.fieldError}>{message}</p>
}

function encodeBasicAuth(username, password) {
  const credentials = `${username}:${password}`
  const bytes = new TextEncoder().encode(credentials)
  let binary = ''

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })

  return `Basic ${btoa(binary)}`
}

const MAX_QTY = 10000
const DROP_SHIP_THRESHOLD = 250
const ZIP_RE = /^\d{5}(-\d{4})?$/

// The shipping calculator is fully built (ZIP field, calculate button, FedEx
// n8n workflow) but hidden pending a team decision on how shipping is actually
// handled. Set VITE_ENABLE_SHIPPING_CALCULATOR=true to turn it back on.
const SHIPPING_CALCULATOR_ENABLED = import.meta.env.VITE_ENABLE_SHIPPING_CALCULATOR === 'true'

function formatUSD(amount) {
  return amount.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function EquipCard({ id, name, description, icon, unitPrice, checked, quantity, locked, wide, onToggle, onQtyChange }) {
  const [rawQty, setRawQty] = useState(String(quantity))
  useEffect(() => { setRawQty(String(quantity)) }, [quantity])

  const commitQty = (val) => {
    const parsed = parseInt(val, 10)
    const clamped = isNaN(parsed) || parsed < 1 ? 1 : Math.min(MAX_QTY, parsed)
    onQtyChange(clamped)
    setRawQty(String(clamped))
  }

  if (wide && locked) {
    return (
      <div className={`${styles.equipCard} ${styles.equipCardLocked} ${styles.transmitterCard}`}>
        <div className={styles.transmitterHeader}>
          <div className={styles.equipIcon}>{icon}</div>
          <div className={styles.equipName}>{name}</div>
          <div className={styles.equipPrice}>${unitPrice} per unit</div>
        </div>
        <div className={styles.transmitterBody}>
          <div className={styles.quantityRow}>
            <button
              type="button"
              className={styles.qtyBtn}
              onClick={() => onQtyChange(Math.max(1, quantity - 1))}
              aria-label="Decrease quantity"
            >−</button>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className={styles.qtyInput}
              value={rawQty}
              onChange={(e) => setRawQty(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={() => commitQty(rawQty)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitQty(rawQty) } }}
              aria-label={`Quantity for ${name}`}
            />
            <button
              type="button"
              className={styles.qtyBtn}
              onClick={() => onQtyChange(Math.min(MAX_QTY, quantity + 1))}
              aria-label="Increase quantity"
            >+</button>
            <span className={styles.unitLabel} aria-hidden="true">units</span>
          </div>
          <div className={styles.equipDesc}>{description}</div>
          <div className={styles.minimumText}>Required minimum of 1</div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`${styles.equipCard} ${checked ? styles.equipCardSelected : ''} ${locked ? styles.equipCardLocked : ''}`}
      role={locked ? undefined : 'button'}
      tabIndex={locked ? undefined : 0}
      onClick={(e) => {
        if (locked) return
        if (e.target.closest(`.${styles.equipQty}`)) return
        onToggle()
      }}
      onKeyDown={(e) => {
        if (locked) return
        // Only toggle when the card itself has focus. Keys pressed in the
        // quantity input or the -/+ buttons bubble up here and must not
        // deselect the item.
        if (e.target !== e.currentTarget) return
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle() }
      }}
      aria-pressed={locked ? undefined : checked}
      aria-label={locked ? undefined : `Select ${name}`}
    >
      {!locked && (
        <span className={`${styles.equipCheck} ${checked ? styles.equipCheckActive : ''}`} aria-hidden="true">
          {checked && (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3.5 8.5 6.5 11.5 12.5 5" />
            </svg>
          )}
        </span>
      )}
      <div className={styles.equipIcon}>{icon}</div>
      <div className={styles.equipName}>{name}</div>
      <div className={styles.equipPrice}>${unitPrice} per unit</div>
      <div className={styles.equipDesc}>{description}</div>
      {locked && <div className={styles.equipLockNote}>Required minimum of 1</div>}

      <div className={styles.equipCardFooter}>
        <div className={`${styles.equipQtyWrap} ${checked ? styles.equipQtyVisible : ''}`} onClick={(e) => e.stopPropagation()}>
          <div className={styles.equipQty}>
            <button
              type="button"
              className={styles.qtyBtn}
              onClick={() => onQtyChange(Math.max(1, quantity - 1))}
              aria-label="Decrease quantity"
              tabIndex={checked ? 0 : -1}
            >−</button>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className={styles.qtyInput}
              value={rawQty}
              onChange={(e) => setRawQty(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={() => commitQty(rawQty)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitQty(rawQty) } }}
              aria-label={`Quantity for ${name}`}
              tabIndex={checked ? 0 : -1}
            />
            <button
              type="button"
              className={styles.qtyBtn}
              onClick={() => onQtyChange(Math.min(MAX_QTY, quantity + 1))}
              aria-label="Increase quantity"
              tabIndex={checked ? 0 : -1}
            >+</button>
            <span className={styles.unitLabel} aria-hidden="true">units</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Initial state ──────────────────────────────────────────────────────────

const MAX_OPPORTUNITY_NUMBER_LENGTH = 20
const MAX_VENUE_NAME_LENGTH = 120

const INITIAL_FORM = {
  eventName:              '',
  eventOpportunityNumber: '',
  eventDetails:           '',
  startDate:              '',
  endDate:                '',
  loadInDate:             '',
  loadOutDate:            '',
  shippingType:           '',
  shippingZip:            '',
  venueName:              '',
  shippingAddress:        '',
  fullName:               '',
  email:                  '',
  phone:                  '',
  notes:                  '',
}

const INITIAL_EQUIPMENT = {
  headset:     { checked: false, quantity: 25 },
  transmitter: { checked: true, quantity: 1 },
  branded:     { checked: false, quantity: 25 },
}

const EQUIPMENT_META = {
  transmitter: {
    name: 'TX-50RF Transmitter',
    unitPrice: 75,
    description: 'Silent Seminar Transmitter with 45 frequencies for better headset coverage in busy expo environments.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--indigo)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="2"/>
        <path d="M16.24 7.76a6 6 0 010 8.49M7.76 7.76a6 6 0 000 8.49"/>
        <path d="M19.07 4.93a10 10 0 010 14.14M4.93 4.93a10 10 0 000 14.14"/>
      </svg>
    ),
  },
  headset: {
    name: '45ch Headset',
    unitPrice: 30,
    description: 'Headset for Silent Seminar featuring 45 radio frequencies to ensure a clear experience.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--indigo)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18v-6a9 9 0 0118 0v6"/>
        <path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3z"/>
        <path d="M3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/>
      </svg>
    ),
  },
  branded: {
    name: 'Custom Branded 45ch Headset',
    unitPrice: 35,
    description: 'Custom-branded headset with your logo or image, featuring all 45 unique radio frequencies for a clear experience.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--indigo)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18v-6a9 9 0 0118 0v6"/>
        <path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3z"/>
        <path d="M3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/>
        <path d="M9 7h6M12 4v3" strokeWidth="1.8"/>
      </svg>
    ),
  },
}

// ─── Validation ─────────────────────────────────────────────────────────────

function getTotalHeadsets(equipment) {
  return (equipment.headset?.checked ? equipment.headset.quantity : 0)
       + (equipment.branded?.checked ? equipment.branded.quantity : 0)
}

// Explicit per-type quantities for the webhook payload. Unchecked items count
// as 0 even though they keep a default quantity in state.
function getEquipmentQuantities(equipment) {
  const qty = (key) => (equipment[key]?.checked ? equipment[key].quantity : 0)
  return {
    headset_qty:     getTotalHeadsets(equipment), // standard + branded
    transmitter_qty: qty('transmitter'),
    branded_qty:     qty('branded'),
  }
}

function getMinLoadInDate(totalHeadsets) {
  if (totalHeadsets < 1000) return ''
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 45)
  return d.toISOString().split('T')[0]
}

function formatDateLabel(isoStr) {
  if (!isoStr) return ''
  const [y, m, d] = isoStr.split('-')
  return `${parseInt(m, 10)}/${parseInt(d, 10)}/${y}`
}

function validateDates(form, totalHeadsets, minLoadIn) {
  const errs = {}
  const { startDate, endDate, loadInDate, loadOutDate } = form

  if (startDate && endDate && startDate > endDate)
    errs.endDate = 'End date must be on or after the start date.'

  if (loadInDate && startDate && loadInDate > startDate)
    errs.loadInDate = 'Load-in date must be on or before the event start date.'

  if (loadOutDate && endDate && loadOutDate < endDate)
    errs.loadOutDate = 'Load-out date must be on or after the event end date.'

  if (totalHeadsets >= 1000 && loadInDate && minLoadIn && loadInDate < minLoadIn)
    errs.loadInDate = `Orders of 1,000 headsets or more require a minimum 45-day lead time. Earliest allowed load-in date: ${formatDateLabel(minLoadIn)}.`

  return errs
}

function validate(form, equipment, liveErrors) {
  const errors = {}
  const email = form.email.trim()

  if (!form.eventName.trim())        errors.eventName       = 'Please enter the event name.'
  if (form.eventOpportunityNumber && !/^[A-Za-z0-9]+$/.test(form.eventOpportunityNumber))
                                     errors.eventOpportunityNumber = 'Event opportunity number can only include letters and numbers.'
  if (form.eventOpportunityNumber.length > MAX_OPPORTUNITY_NUMBER_LENGTH)
                                     errors.eventOpportunityNumber = `Event opportunity number must be ${MAX_OPPORTUNITY_NUMBER_LENGTH} characters or fewer.`
  if (!form.startDate)               errors.startDate       = 'Required.'
  if (!form.endDate)                 errors.endDate         = 'Required.'
  if (!form.loadInDate)              errors.loadInDate      = 'Required.'
  if (!form.loadOutDate)             errors.loadOutDate     = 'Required.'
  if (!form.shippingType)            errors.shippingType    = 'Please select an address type.'
  if (SHIPPING_CALCULATOR_ENABLED && !ZIP_RE.test(form.shippingZip.trim()))
                                     errors.shippingZip     = 'Please enter a valid 5-digit ZIP code.'
  if (!form.venueName.trim())        errors.venueName       = 'Please enter the venue or hotel name.'
  else if (form.venueName.trim().length > MAX_VENUE_NAME_LENGTH)
                                     errors.venueName       = `Venue / hotel name must be ${MAX_VENUE_NAME_LENGTH} characters or fewer.`
  if (!form.shippingAddress.trim())  errors.shippingAddress = 'Please enter a shipping address.'
  if (!form.fullName.trim())         errors.fullName        = 'Please enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
                                     errors.email           = 'Please enter a valid email address.'
  else if (!/@(encoreglobal|showgear)\.com$/i.test(email))
                                     errors.email           = 'Please use your @encoreglobal.com or @showgear.com email address.'
  if (form.phone.replace(/\D/g,'').length < 10)
                                     errors.phone           = 'Please enter a valid phone number (at least 10 digits).'

  if (!equipment.transmitter?.checked || equipment.transmitter.quantity < 1)
                                     errors.equipment       = 'At least one transmitter is required for every order.'

  const anyEquip = Object.values(equipment).some(e => e.checked)
  if (!anyEquip && !errors.equipment)
    errors.equipment = 'Please select at least one piece of equipment.'

  // Merge live date errors (only where no "Required" error already exists)
  for (const [key, msg] of Object.entries(liveErrors)) {
    if (!errors[key]) errors[key] = msg
  }

  return errors
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function SilentSeminarForm({ embedded = false }) {
  const [form, setForm]           = useState(INITIAL_FORM)
  const [equipment, setEquipment] = useState(INITIAL_EQUIPMENT)
  const [errors, setErrors]       = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading]     = useState(false)
  const [summary, setSummary]     = useState(null)

  // Shipping estimate: a quote is tied to the exact ZIP + equipment selection
  // it was calculated for (the "signature"); any change makes it stale.
  const [shippingQuote, setShippingQuote]   = useState(null)
  const [shippingStatus, setShippingStatus] = useState('idle') // idle | loading | done | error
  const [shippingError, setShippingError]   = useState(null)

  const totalHeadsets = getTotalHeadsets(equipment)
  const minLoadIn     = getMinLoadInDate(totalHeadsets)

  const orderLines = useMemo(() =>
    Object.entries(equipment)
      .filter(([, v]) => v.checked)
      .map(([key, v]) => ({
        key,
        name:      EQUIPMENT_META[key].name,
        quantity:  v.quantity,
        unitPrice: EQUIPMENT_META[key].unitPrice,
        lineTotal: EQUIPMENT_META[key].unitPrice * v.quantity,
      })),
    [equipment])

  const equipmentSubtotal = orderLines.reduce((sum, line) => sum + line.lineTotal, 0)

  const quoteSignature = useMemo(
    () => `${form.shippingZip.trim()}|${orderLines.map(l => `${l.key}:${l.quantity}`).join(',')}`,
    [form.shippingZip, orderLines],
  )
  const quoteIsCurrent   = shippingStatus === 'done' && shippingQuote?.signature === quoteSignature
  const shippingIncluded = quoteIsCurrent && !shippingQuote.dropShip && typeof shippingQuote.amount === 'number'
  const estimatedTotal   = equipmentSubtotal + (shippingIncluded ? shippingQuote.amount : 0)
  const canSubmit        = !SHIPPING_CALCULATOR_ENABLED || quoteIsCurrent

  const liveErrors = useMemo(
    () => validateDates(form, totalHeadsets, minLoadIn),
    [form, totalHeadsets, minLoadIn],
  )

  const dateErrorFor = useCallback((field) => {
    return errors[field] || liveErrors[field] || ''
  }, [errors, liveErrors])

  const setField = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setErrors(prev => { const next = { ...prev }; delete next[field]; return next })
  }, [])

  const toggleEquip = useCallback((key) => {
    if (key === 'transmitter') return

    setEquipment(prev => ({
      ...prev,
      [key]: { ...prev[key], checked: !prev[key].checked },
    }))
    setErrors(prev => { const next = { ...prev }; delete next.equipment; delete next.loadInDate; return next })
  }, [])

  const setQty = useCallback((key, qty) => {
    setEquipment(prev => ({ ...prev, [key]: { ...prev[key], quantity: qty } }))
    setErrors(prev => { const next = { ...prev }; delete next.loadInDate; return next })
  }, [])

  const handleCalculateShipping = async () => {
    const zip = form.shippingZip.trim()
    if (!ZIP_RE.test(zip)) {
      setErrors(prev => ({ ...prev, shippingZip: 'Enter a valid ZIP code to calculate shipping.' }))
      document.getElementById('shippingZip')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const signature = quoteSignature
    setShippingStatus('loading')
    setShippingError(null)

    try {
      // Orders past the drop-ship threshold never get a parcel rate, so resolve
      // locally without hitting the webhook. The workflow enforces this too.
      if (totalHeadsets > DROP_SHIP_THRESHOLD) {
        setShippingQuote({
          signature,
          dropShip: true,
          amount: null,
          message: `Orders over ${DROP_SHIP_THRESHOLD} headsets are drop shipped. ShowGear will quote shipping with your official quote.`,
        })
        setShippingStatus('done')
        return
      }

      const webhookUrl = import.meta.env.VITE_SHIPPING_WEBHOOK_URL
      let data

      if (webhookUrl) {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            destination_zip: zip,
            quote_signature: signature,
            equipment: orderLines.map(l => ({ key: l.key, name: l.name, quantity: l.quantity })),
          }),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        data = await res.json()
        if (data.status !== 'ok') throw new Error(data.error || 'Shipping calculation failed')
      } else {
        // Dev mode: simulate a round-trip estimate
        await new Promise(r => setTimeout(r, 900))
        const cases = Math.ceil(totalHeadsets / 25)
        const transmitters = equipment.transmitter.quantity
        data = {
          status: 'ok',
          drop_ship: false,
          service: 'Demo estimate',
          currency: 'USD',
          round_trip: true,
          estimated_shipping: (cases * 45 + transmitters * 25) * 2,
          quote_signature: signature,
        }
      }

      setShippingQuote({
        signature: data.quote_signature || signature,
        dropShip: !!data.drop_ship,
        amount: typeof data.estimated_shipping === 'number' ? data.estimated_shipping : null,
        service: data.service || null,
        currency: data.currency || 'USD',
        roundTrip: data.round_trip !== false,
        message: data.message || null,
      })
      setShippingStatus('done')
    } catch (err) {
      console.error(err)
      setShippingError('Could not calculate shipping. Please try again or contact ShowGear directly.')
      setShippingStatus('error')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) return
    const errs = validate(form, equipment, liveErrors)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      const firstErrEl = document.querySelector('[data-error="true"]')
      firstErrEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setLoading(true)

    const selectedEquipment = orderLines.map(line => ({
      item:       line.name,
      quantity:   line.quantity,
      unit_price: line.unitPrice,
      line_total: line.lineTotal,
    }))

    const payload = {
      event_name:               form.eventName,
      event_opportunity_number: form.eventOpportunityNumber,
      event_details:            form.eventDetails,
      start_date:               form.startDate,
      end_date:                 form.endDate,
      load_in_date:             form.loadInDate,
      load_out_date:            form.loadOutDate,
      shipping_address_type:    form.shippingType,
      shipping_zip:             form.shippingZip.trim(),
      venue_name:               form.venueName.trim(),
      shipping_address:         form.shippingAddress,
      full_name:                form.fullName,
      email:                    form.email,
      phone:                    form.phone,
      notes:                    form.notes,
      equipment:                selectedEquipment,
      ...getEquipmentQuantities(equipment),
      equipment_subtotal:       equipmentSubtotal,
      shipping_estimate: SHIPPING_CALCULATOR_ENABLED && shippingQuote ? {
        drop_ship:  shippingQuote.dropShip,
        amount:     shippingQuote.amount,
        currency:   shippingQuote.currency || 'USD',
        service:    shippingQuote.service || null,
        round_trip: shippingQuote.roundTrip !== false,
      } : null,
      estimated_total:          estimatedTotal,
      submitted_at:             new Date().toISOString(),
      source:                   'encore-silent-seminar-portal',
    }

    try {
      const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_URL
      const webhookUsername = import.meta.env.VITE_N8N_WEBHOOK_USERNAME
      const webhookPassword = import.meta.env.VITE_N8N_WEBHOOK_PASSWORD

      if (webhookUrl) {
        if (!webhookUsername || !webhookPassword) {
          throw new Error('Missing n8n basic auth credentials')
        }

        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: encodeBasicAuth(webhookUsername, webhookPassword),
          },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
      } else {
        // Dev mode: simulate delay
        await new Promise(r => setTimeout(r, 1200))
      }

      setSummary({
        eventName:  payload.event_name,
        ...(payload.event_opportunity_number && { opportunityNumber: `Opportunity #: ${payload.event_opportunity_number}` }),
        dates:      `${payload.start_date} to ${payload.end_date}`,
        venue:      `Venue / hotel: ${payload.venue_name}`,
        shipping:   `Ship to ${payload.shipping_address_type}: ${payload.shipping_address.split('\n')[0]}`,
        equipment:  selectedEquipment.map(e => `${e.quantity}x ${e.item}`).join(', '),
        shippingCost: SHIPPING_CALCULATOR_ENABLED && shippingQuote
          ? (shippingQuote.dropShip
              ? 'Shipping: drop ship, quoted separately by ShowGear'
              : `Estimated shipping (round trip): ${formatUSD(shippingQuote.amount)}`)
          : 'Shipping costs will be calculated for your invoice',
        total: SHIPPING_CALCULATOR_ENABLED && shippingQuote && !shippingQuote.dropShip
          ? `Estimated total: ${formatUSD(estimatedTotal)}`
          : `Estimated equipment total: ${formatUSD(estimatedTotal)} (excludes shipping)`,
      })
      setSubmitted(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })

    } catch (err) {
      console.error(err)
      alert('Something went wrong submitting your order. Please try again or contact ShowGear directly.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setForm(INITIAL_FORM)
    setEquipment(INITIAL_EQUIPMENT)
    setErrors({})
    setSummary(null)
    setSubmitted(false)
    setShippingQuote(null)
    setShippingStatus('idle')
    setShippingError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className={embedded ? undefined : styles.page}>

      {/* ── Header ── */}
      {!embedded && (
        <header className={styles.header}>
          <a className={styles.logoLockup} href="#" aria-label="Encore">
            <ForwardIcon />
            <span className={styles.wordmark}>encore<sup>SM</sup></span>
          </a>
          <HeaderPixels />
        </header>
      )}

      {/* ── Main ── */}
      <main className={styles.main}>
        <div className={styles.card}>

          {/* Card header */}
          <div className={styles.cardHeader}>
            <div className={styles.cardHeaderBg} aria-hidden="true">
              <svg width="130" height="90" viewBox="0 0 130 90" fill="none">
                <rect x="65" y="10" width="40" height="40" transform="rotate(45 85 30)" fill="white"/>
                <rect x="88" y="32" width="28" height="28" transform="rotate(45 102 46)" fill="white"/>
                <rect x="46" y="38" width="22" height="22" transform="rotate(45 57 49)" fill="white"/>
                <rect x="96" y="7" width="16" height="16" transform="rotate(45 104 15)" fill="white"/>
              </svg>
            </div>
            <h1 className={styles.cardTitle}>Silent Seminar Order</h1>
            <p className={styles.cardSubtitle}>Complete the form below and we'll send your official quote right away. We're here to make your event seamless.</p>
          </div>

          {/* ── Success state ── */}
          {submitted && summary ? (
            <div className={styles.successState} role="alert">
              <div className={styles.successIcon}>
                <svg width="62" height="62" viewBox="0 0 62 62" fill="none" aria-hidden="true">
                  <rect x="15" y="15" width="32" height="32" rx="1" transform="rotate(45 31 31)" fill="#1B1464"/>
                  <path d="M22 31.5L28 37.5L40 25.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h2 className={styles.successTitle}>Order received. Nice work!</h2>
              <p className={styles.successText}>Your silent seminar order has been submitted. The ShowGear team will follow up with your official quote shortly.</p>
              <div className={styles.successDetails}>
                {Object.values(summary).map((line, i) => (
                  <span key={i} className={styles.successDetailLine}>{line}</span>
                ))}
              </div>
              <button className={styles.newOrderBtn} onClick={handleReset} type="button">
                Submit another order
              </button>
            </div>
          ) : (

          /* ── Form ── */
          <div className={styles.formBody}>
            <form onSubmit={handleSubmit} noValidate>

              {/* ── Section 1: Event Information ── */}
              <section className={styles.formSection}>
                <SectionHeading label="Event information" />

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="eventName">
                    Event name <span className={styles.req}>*</span>
                  </label>
                  <input
                    className={`${styles.input} ${errors.eventName ? styles.inputError : ''}`}
                    id="eventName" type="text"
                    placeholder="e.g. Acme Corp Annual Summit 2025"
                    value={form.eventName}
                    onChange={e => setField('eventName', e.target.value)}
                    data-error={!!errors.eventName}
                  />
                  <FieldError message={errors.eventName} show={!!errors.eventName} />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="eventOpportunityNumber">
                    Event opportunity number
                  </label>
                  <input
                    className={`${styles.input} ${errors.eventOpportunityNumber ? styles.inputError : ''}`}
                    id="eventOpportunityNumber" type="text"
                    placeholder="e.g. OPP12345"
                    maxLength={MAX_OPPORTUNITY_NUMBER_LENGTH}
                    value={form.eventOpportunityNumber}
                    onChange={e => setField('eventOpportunityNumber', e.target.value.replace(/[^A-Za-z0-9]/g, ''))}
                    data-error={!!errors.eventOpportunityNumber}
                  />
                  <p className={styles.fieldHint}>Alphanumeric only</p>
                  <FieldError message={errors.eventOpportunityNumber} show={!!errors.eventOpportunityNumber} />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="eventDetails">Event details</label>
                  <textarea
                    className={styles.textarea}
                    id="eventDetails"
                    placeholder="Describe your event format, audience size, or any relevant context…"
                    value={form.eventDetails}
                    onChange={e => setField('eventDetails', e.target.value)}
                  />
                </div>

                <div className={`${styles.fieldGroup} ${styles.row2}`}>
                  {[
                    { id: 'startDate', label: 'Start date', field: 'startDate' },
                    { id: 'endDate',   label: 'End date',   field: 'endDate' },
                  ].map(({ id, label, field }) => {
                    const err = dateErrorFor(field)
                    return (
                      <div key={id}>
                        <label className={styles.label} htmlFor={id}>
                          {label} <span className={styles.req}>*</span>
                        </label>
                        <input
                          className={`${styles.input} ${err ? styles.inputError : ''}`}
                          id={id} type="date"
                          value={form[field]}
                          onChange={e => setField(field, e.target.value)}
                          data-error={!!err}
                          aria-invalid={!!err}
                        />
                        <FieldError message={err} show={!!err} />
                      </div>
                    )
                  })}
                </div>

                <p className={styles.fieldNote}>Start date and end date should reflect the event dates.</p>

                <div className={`${styles.fieldGroup} ${styles.row2}`}>
                  {[
                    { id: 'loadInDate',  label: 'Load-in date',  field: 'loadInDate' },
                    { id: 'loadOutDate', label: 'Load-out date', field: 'loadOutDate' },
                  ].map(({ id, label, field }) => {
                    const err = dateErrorFor(field)
                    return (
                      <div key={id}>
                        <label className={styles.label} htmlFor={id}>
                          {label} <span className={styles.req}>*</span>
                        </label>
                        <input
                          className={`${styles.input} ${err ? styles.inputError : ''}`}
                          id={id} type="date"
                          value={form[field]}
                          onChange={e => setField(field, e.target.value)}
                          min={field === 'loadInDate' && minLoadIn ? minLoadIn : undefined}
                          data-error={!!err}
                          aria-invalid={!!err}
                        />
                        <FieldError message={err} show={!!err} />
                      </div>
                    )
                  })}
                </div>

                <div className={`${styles.fieldGroup} ${SHIPPING_CALCULATOR_ENABLED ? styles.row2 : ''}`}>
                  <div>
                    <label className={styles.label} htmlFor="shippingType">
                      Shipping address type <span className={styles.req}>*</span>
                    </label>
                    <select
                      className={`${styles.select} ${errors.shippingType ? styles.inputError : ''}`}
                      id="shippingType"
                      value={form.shippingType}
                      onChange={e => setField('shippingType', e.target.value)}
                      data-error={!!errors.shippingType}
                    >
                      <option value="" disabled>Select address type</option>
                      <option value="Venue">Venue</option>
                      <option value="Preferred AV Vendor">Preferred AV Vendor</option>
                      <option value="Other">Other</option>
                    </select>
                    <FieldError message={errors.shippingType} show={!!errors.shippingType} />
                  </div>
                  {SHIPPING_CALCULATOR_ENABLED && (
                    <div>
                      <label className={styles.label} htmlFor="shippingZip">
                        Shipping ZIP code <span className={styles.req}>*</span>
                      </label>
                      <input
                        className={`${styles.input} ${errors.shippingZip ? styles.inputError : ''}`}
                        id="shippingZip" type="text"
                        inputMode="numeric"
                        placeholder="e.g. 80202"
                        maxLength={10}
                        value={form.shippingZip}
                        onChange={e => setField('shippingZip', e.target.value.replace(/[^0-9-]/g, ''))}
                        data-error={!!errors.shippingZip}
                      />
                      <p className={styles.fieldHint}>Used to calculate estimated shipping</p>
                      <FieldError message={errors.shippingZip} show={!!errors.shippingZip} />
                    </div>
                  )}
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="venueName">
                    Venue / Hotel Name <span className={styles.req}>*</span>
                  </label>
                  <input
                    className={`${styles.input} ${errors.venueName ? styles.inputError : ''}`}
                    id="venueName" type="text"
                    placeholder="e.g. Hyatt Regency Chicago"
                    maxLength={MAX_VENUE_NAME_LENGTH}
                    value={form.venueName}
                    onChange={e => setField('venueName', e.target.value)}
                    onBlur={e => setField('venueName', e.target.value.trim())}
                    data-error={!!errors.venueName}
                  />
                  <FieldError message={errors.venueName} show={!!errors.venueName} />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="shippingAddress">
                    Shipping address <span className={styles.req}>*</span>
                  </label>
                  <textarea
                    className={`${styles.textarea} ${errors.shippingAddress ? styles.inputError : ''}`}
                    id="shippingAddress"
                    placeholder="Street address, city, state, ZIP…"
                    style={{ minHeight: '72px' }}
                    value={form.shippingAddress}
                    onChange={e => setField('shippingAddress', e.target.value)}
                    data-error={!!errors.shippingAddress}
                  />
                  <FieldError message={errors.shippingAddress} show={!!errors.shippingAddress} />
                </div>
              </section>

              <div className={styles.divider} />

              {/* ── Section 2: Signer Information ── */}
              <section className={styles.formSection}>
                <SectionHeading label="Signer information" />

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="fullName">
                    Full name <span className={styles.req}>*</span>
                  </label>
                  <input
                    className={`${styles.input} ${errors.fullName ? styles.inputError : ''}`}
                    id="fullName" type="text"
                    placeholder="Alex Rivera"
                    autoComplete="name"
                    value={form.fullName}
                    onChange={e => setField('fullName', e.target.value)}
                    data-error={!!errors.fullName}
                  />
                  <FieldError message={errors.fullName} show={!!errors.fullName} />
                </div>

                <div className={`${styles.fieldGroup} ${styles.row2}`}>
                  <div>
                    <label className={styles.label} htmlFor="email">
                      Email address <span className={styles.req}>*</span>
                    </label>
                    <input
                      className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
                      id="email" type="email"
                      placeholder="your.name@encoreglobal.com"
                      autoComplete="email"
                      value={form.email}
                      onChange={e => setField('email', e.target.value)}
                      data-error={!!errors.email}
                    />
                    <p className={styles.fieldHint}>Use your @encoreglobal.com or @showgear.com email address.</p>
                    <FieldError message={errors.email} show={!!errors.email} />
                  </div>
                  <div>
                    <label className={styles.label} htmlFor="phone">
                      Phone number <span className={styles.req}>*</span>
                    </label>
                    <input
                      className={`${styles.input} ${errors.phone ? styles.inputError : ''}`}
                      id="phone" type="tel"
                      placeholder="(555) 123-4567"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={e => setField('phone', e.target.value)}
                      data-error={!!errors.phone}
                    />
                    <p className={styles.fieldHint}>Format: (555) 123-4567, at least 10 digits</p>
                    <FieldError message={errors.phone} show={!!errors.phone} />
                  </div>
                </div>
              </section>

              <div className={styles.divider} />

              {/* ── Section 3: Additional Information ── */}
              <section className={styles.formSection}>
                <SectionHeading label="Additional information" />

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="notes">
                    Additional notes or special requirements
                  </label>
                  <textarea
                    className={styles.textarea}
                    id="notes"
                    placeholder="Anything else we should know about your event…"
                    value={form.notes}
                    onChange={e => setField('notes', e.target.value)}
                  />
                </div>
              </section>

              <div className={styles.divider} />

              {/* ── Section 5: Equipment Selection ── */}
              <section className={styles.formSection}>
                <SectionHeading label="Equipment selection" />

                <p className={styles.equipIntro}>
                  Select the equipment you need for your event.{' '}
                  <span className={styles.req}>*</span>
                </p>
                <p className={styles.fieldNote}>
                  One transmitter is included by default and required for every order. Increase the transmitter quantity if you need additional broadcasts.
                </p>

                {/* Section A: Transmitter (full width, required) */}
                <div className={styles.equipSectionLabel}>Transmitter (Required)</div>
                <div className={styles.transmitterWrap}>
                  <EquipCard
                    id="transmitter"
                    name={EQUIPMENT_META.transmitter.name}
                    description={EQUIPMENT_META.transmitter.description}
                    icon={EQUIPMENT_META.transmitter.icon}
                    unitPrice={EQUIPMENT_META.transmitter.unitPrice}
                    checked={equipment.transmitter.checked}
                    quantity={equipment.transmitter.quantity}
                    locked
                    wide
                    onToggle={() => {}}
                    onQtyChange={(qty) => setQty('transmitter', qty)}
                  />
                </div>

                <div className={styles.equipDivider} />

                {/* Section B: Headsets (responsive grid) */}
                <div className={styles.equipSectionLabel}>Headsets</div>
                <div className={styles.headsetGrid}>
                  {Object.entries(EQUIPMENT_META)
                    .filter(([key]) => key !== 'transmitter')
                    .map(([key, meta]) => (
                      <EquipCard
                        key={key}
                        id={key}
                        name={meta.name}
                        description={meta.description}
                        icon={meta.icon}
                        unitPrice={meta.unitPrice}
                        checked={equipment[key].checked}
                        quantity={equipment[key].quantity}
                        locked={false}
                        onToggle={() => toggleEquip(key)}
                        onQtyChange={(qty) => setQty(key, qty)}
                      />
                    ))}
                </div>
                <div className={styles.headsetHelperArea}>
                  {totalHeadsets >= 1000 && (
                    <p className={styles.leadTimeNote}>
                      <strong>Orders of 1,000 headsets or more require a minimum 45-day lead time.</strong>{' '}
                      Earliest allowed load-in date: {formatDateLabel(minLoadIn)}.
                    </p>
                  )}
                </div>
                <FieldError message={errors.equipment} show={!!errors.equipment} />
              </section>

              <div className={styles.divider} />

              {/* ── Section 6: Order Summary ── */}
              <section className={styles.formSection}>
                <SectionHeading label="Order summary" />

                <div className={styles.orderSummary}>
                  {orderLines.map(line => (
                    <div key={line.key} className={styles.summaryLine}>
                      <div className={styles.summaryItem}>
                        <span className={styles.summaryItemName}>{line.name}</span>
                        <span className={styles.summaryItemDetail}>
                          {line.quantity.toLocaleString('en-US')} × {formatUSD(line.unitPrice)}
                        </span>
                      </div>
                      <span className={styles.summaryItemTotal}>{formatUSD(line.lineTotal)}</span>
                    </div>
                  ))}

                  <div className={styles.summaryDivider} />

                  <div className={styles.summaryLine}>
                    <div className={styles.summaryItem}>
                      <span className={styles.summaryLabel}>Shipping</span>
                      {shippingIncluded && (
                        <span className={styles.summaryItemDetail}>
                          Round trip{shippingQuote.service ? ` · ${shippingQuote.service}` : ''}
                        </span>
                      )}
                    </div>
                    {!SHIPPING_CALCULATOR_ENABLED ? (
                      <span className={styles.summaryShipping}>Calculated for your invoice</span>
                    ) : shippingStatus === 'loading' ? (
                      <span className={styles.summaryShipping}>Calculating…</span>
                    ) : quoteIsCurrent && shippingQuote.dropShip ? (
                      <span className={styles.summaryShipping}>Drop ship, quoted separately</span>
                    ) : shippingIncluded ? (
                      <span className={styles.summaryItemTotal}>{formatUSD(shippingQuote.amount)}</span>
                    ) : shippingQuote || shippingStatus === 'error' ? (
                      <span className={styles.summaryShippingStale}>Recalculation needed</span>
                    ) : (
                      <span className={styles.summaryShipping}>Not yet calculated</span>
                    )}
                  </div>

                  <div className={`${styles.summaryLine} ${styles.summaryTotalLine}`}>
                    <span className={styles.summaryTotalLabel}>
                      {shippingIncluded ? 'Estimated total' : 'Estimated equipment total'}
                    </span>
                    <span className={styles.summaryTotalValue}>{formatUSD(estimatedTotal)}</span>
                  </div>
                </div>

                {!SHIPPING_CALCULATOR_ENABLED && (
                  <p className={styles.dropShipNote}>
                    Shipping costs will be calculated and included on your invoice.
                  </p>
                )}

                {SHIPPING_CALCULATOR_ENABLED && (
                  <div className={styles.calcShippingRow}>
                    <button
                      type="button"
                      className={styles.calcShippingBtn}
                      onClick={handleCalculateShipping}
                      disabled={shippingStatus === 'loading'}
                    >
                      {shippingStatus === 'loading'
                        ? 'Calculating…'
                        : shippingQuote && !quoteIsCurrent
                          ? 'Recalculate estimated shipping'
                          : 'Calculate estimated shipping'}
                    </button>
                    {shippingError && shippingStatus === 'error' && (
                      <p className={styles.fieldError}>{shippingError}</p>
                    )}
                    {quoteIsCurrent && shippingQuote.dropShip && (
                      <p className={styles.dropShipNote}>
                        {shippingQuote.message || `Orders over ${DROP_SHIP_THRESHOLD} headsets are drop shipped. ShowGear will quote shipping with your official quote.`}
                      </p>
                    )}
                    {shippingQuote && !quoteIsCurrent && shippingStatus !== 'loading' && shippingStatus !== 'error' && (
                      <p className={styles.staleHint}>
                        Your selections changed. Recalculate shipping before submitting.
                      </p>
                    )}
                  </div>
                )}

                <p className={styles.fieldHint}>
                  {SHIPPING_CALCULATOR_ENABLED
                    ? 'Pricing shown is an estimate. Final pricing will be confirmed on your official quote.'
                    : 'Pricing shown is an estimate and excludes shipping. Final pricing will be confirmed on your official quote.'}
                </p>
              </section>

              {/* ── Submit ── */}
              <div className={styles.submitWrap}>
                <button
                  type="submit"
                  className={styles.submitBtn}
                  disabled={loading || !canSubmit}
                >
                  {loading ? <span className={styles.spinner} aria-hidden="true" /> : 'Submit order'}
                </button>
                {!canSubmit && (
                  <p className={styles.submitHint}>
                    Calculate estimated shipping above to enable submission.
                  </p>
                )}
              </div>

            </form>
          </div>
          )}

        </div>
      </main>

      {!embedded && (
        <footer className={styles.footer}>
          Powered by{' '}
          <a href="https://showgear.com" target="_blank" rel="noopener noreferrer">
            ShowGear Productions
          </a>
          {' '}·{' '}Silent Seminar order portal for Encore Team Members
        </footer>
      )}
    </div>
  )
}
