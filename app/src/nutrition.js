export function calculateNutrition(nutrition) {
  const weight = Math.min(250, Math.max(35, Number(nutrition.weight) || 0))
  const height = Math.min(230, Math.max(120, Number(nutrition.height) || 0))
  const age = Math.min(100, Math.max(14, Number(nutrition.age) || 0))
  const activity = Number(nutrition.activity) || 1.2
  const base = 10 * weight + 6.25 * height - 5 * age + (nutrition.sex === 'male' ? 5 : -161)
  const maintenance = Math.round(base * activity)
  const calories = Math.round(
    nutrition.goal === 'lose'
      ? maintenance - 350
      : nutrition.goal === 'gain'
        ? maintenance + 300
        : maintenance,
  )
  const protein = Math.round(weight * (nutrition.goal === 'gain' ? 2 : 1.8))
  const fat = Math.round(weight * 0.9)
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4))

  return {
    bmr: Math.round(base),
    maintenance,
    calories,
    protein,
    fat,
    carbs,
  }
}
