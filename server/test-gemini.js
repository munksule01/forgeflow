require('dotenv').config()
const { GoogleGenerativeAI } = require('@google/generative-ai')

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

async function testModels() {
  const models = ['gemini-flash-latest']
  
  console.log('Testing gemini-flash-latest with your API key...\n')
  
  for (const modelName of models) {
    try {
      console.log(`Testing ${modelName}...`)
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent('Say hello')
      const response = await result.response
      console.log(`✓ ${modelName} WORKS!`)
      console.log(`Response: ${response.text()}\n`)
      return modelName
    } catch (err) {
      console.log(`✗ ${modelName} failed:`)
      console.log(err.message)
    }
  }
}

testModels()
