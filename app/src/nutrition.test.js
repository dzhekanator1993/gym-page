import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateNutrition } from './nutrition.js'

test('calculates Mifflin-San Jeor maintenance for a male', () => {
  const result = calculateNutrition({
    sex: 'male',
    age: 30,
    height: 178,
    weight: 82,
    activity: 1.55,
    goal: 'maintain',
  })

  assert.deepEqual(result, {
    bmr: 1788,
    maintenance: 2771,
    calories: 2771,
    protein: 148,
    fat: 74,
    carbs: 378,
  })
})

test('calculates Mifflin-San Jeor maintenance for a female', () => {
  const result = calculateNutrition({
    sex: 'female',
    age: 30,
    height: 178,
    weight: 82,
    activity: 1.55,
    goal: 'maintain',
  })

  assert.equal(result.bmr, 1622)
  assert.equal(result.maintenance, 2513)
  assert.equal(result.calories, 2513)
})

test('applies calorie deficit and surplus goals', () => {
  const base = {
    sex: 'male',
    age: 30,
    height: 178,
    weight: 82,
    activity: 1.55,
  }

  assert.equal(calculateNutrition({ ...base, goal: 'lose' }).calories, 2421)
  assert.equal(calculateNutrition({ ...base, goal: 'gain' }).calories, 3071)
})
