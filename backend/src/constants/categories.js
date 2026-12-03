export const DETECTION_CATEGORIES = {
  'Healthy White': {
    healthStatus: 'healthy',
    summary: 'Clean, bright white mycelium or fruiting body growth with no visual signs of contamination.',
    explanation:
      'Visual features match healthy oyster mushroom colonization and fruiting tissue with uniform white coloration and intact surface structure.',
    recommendations: [
      'Continue standard clean cultivation practices and routine visual checks.',
      'Harvest mature clusters at the optimal cap-edge stage.',
      'Maintain clean handling tools and sanitize surfaces between flushes.'
    ]
  },
  'Creamy / Off-White': {
    healthStatus: 'attention',
    summary: 'Mild cream or off-white tint that may reflect normal aging, drying, or early physiological stress.',
    explanation:
      'Coloration has shifted slightly away from bright white toward cream/off-white. This can occur naturally with strain maturity or mild surface drying, but warrants closer monitoring.',
    recommendations: [
      'Inspect the bag or block visually for softening, sour odor, or spreading discoloration.',
      'Re-screen the same batch within 24 hours to confirm stability.',
      'Keep the sample separated from newly inoculated spawn bags until confirmed normal.'
    ]
  },
  'Green Contamination': {
    healthStatus: 'contaminated',
    summary: 'Green sporulating patches characteristic of Trichoderma or competing green mold.',
    explanation:
      'Distinct green patches detected on the substrate or fruiting area. Green mold spreads rapidly via airborne spores and can overtake oyster mycelium.',
    recommendations: [
      'Isolate and seal the affected bag or block immediately without opening it in clean growing areas.',
      'Inspect adjacent bags carefully for early white-to-green patch transitions.',
      'Sanitize shelves, tools, and work surfaces and review substrate pasteurization or sterilization.'
    ]
  },
  'Pink Contamination': {
    healthStatus: 'contaminated',
    summary: 'Pink, salmon, or orange-pink growth indicating Neurospora or bacterial/yeast contamination.',
    explanation:
      'Abnormal pink/orange surface colonization detected. Fast-spreading pink molds and bacterial biofilms compete aggressively and release spores.',
    recommendations: [
      'Remove and bag the contaminated unit immediately to prevent spore dispersal.',
      'Wash hands, gloves, and harvesting knives before touching healthy blocks.',
      'Audit inoculation hygiene and air filtration in the spawn/incubation area.'
    ]
  },
  'Yellow Abnormality': {
    healthStatus: 'attention',
    summary: 'Yellowing or amber metabolite pooling indicating stress or early microbial competition.',
    explanation:
      'Yellowish discoloration or amber exudate spots detected on mycelium or cap margins. This often reflects mycelial stress response or secondary bacterial activity.',
    recommendations: [
      'Check for excess surface moisture pooling on caps or inside bag folds.',
      'Isolate heavily yellowed blocks from high-value clean batches and re-screen in 24 hours.',
      'Avoid misting directly onto stalled or yellowing clusters.'
    ]
  },
  'Brown Blotch': {
    healthStatus: 'attention',
    summary: 'Brown, sunken, or water-soaked blotches consistent with bacterial blotch patterns.',
    explanation:
      'Darkened brown lesions or blotchy spots detected on cap surfaces, commonly associated with surface bacterial colonization when water films persist.',
    recommendations: [
      'Discard severely spotted caps and avoid mixing them with clean harvest.',
      'Reduce surface wetness and avoid handling wet fruiting bodies between batches.',
      'Sanitize harvesting blades and containers after handling affected clusters.'
    ]
  },
  'Possible Insect Infestation': {
    healthStatus: 'contaminated',
    summary: 'Visual patterns suggesting fungus gnat, mite, or larval feeding damage and debris.',
    explanation:
      'Surface pitting, tunneling, darkened frass/debris, or irregular tissue damage consistent with potential pest activity.',
    recommendations: [
      'Quarantine the affected bag/block immediately to stop adult insects from spreading.',
      'Inspect nearby substrate openings and filter patches for larvae or tiny flies.',
      'Dispose of heavily infested substrate away from the cultivation facility and check screen seals.'
    ]
  },
  'No / Abnormal Growth': {
    healthStatus: 'attention',
    summary: 'Absent colonization, stalled pinning, or severely deformed fruiting structures.',
    explanation:
      'The image shows little to no viable mycelial coverage or exhibits malformed, stunted, or abnormal growth patterns.',
    recommendations: [
      'Check spawn viability, substrate preparation, and bag sealing integrity.',
      'Verify the image is well-lit, focused, and framed clearly on the mushroom or substrate.',
      'Monitor for 48 hours or discard non-colonizing bags to avoid attracting secondary mold.'
    ]
  }
};

export const CATEGORY_NAMES = Object.keys(DETECTION_CATEGORIES);

export const AI_DISCLAIMER =
  'AI prediction is an assistive visual screening indicator only and is not a confirmed laboratory or microbiological diagnosis.';

export function buildScreeningAssessment({ predictedClass, confidence, lowConfidenceThreshold = 65 }) {
  const category = DETECTION_CATEGORIES[predictedClass];
  if (!category) {
    throw new Error(`Unsupported prediction class: ${predictedClass}`);
  }

  const roundedConfidence = Math.round(confidence * 10) / 10;
  const isLowConfidence = roundedConfidence < lowConfidenceThreshold;
  const healthStatus = isLowConfidence ? 'uncertain' : category.healthStatus;

  const explanation = isLowConfidence
    ? `Low-confidence prediction (${roundedConfidence}% < ${lowConfidenceThreshold}% threshold). The model leaned toward "${predictedClass}", but visual ambiguity is high. ${category.explanation}`
    : category.explanation;

  const recommendations = isLowConfidence
    ? [
        'Retake the photo under bright, even lighting with sharp focus on the area of concern.',
        'Perform a careful manual visual inspection before making isolation or harvest decisions.',
        ...category.recommendations.slice(0, 2)
      ]
    : category.recommendations;

  return {
    predictedClass,
    confidence: roundedConfidence,
    healthStatus,
    isLowConfidence,
    explanation,
    recommendations
  };
}
