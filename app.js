const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')

const app = express()
app.use(express.json())

const databasePath = path.join(__dirname, 'todoApplication.db')
let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: databasePath,
      driver: sqlite3.Database,
    })

    app.listen(3000, () => {
      console.log('Server running at http://localhost:3000')
    })
  } catch (error) {
    console.log(`DB Error: ${error.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

const hasStatusProperty = queryObject => {
  return queryObject.status !== undefined
}

const hasPriorityProperty = queryObject => {
  return queryObject.priority !== undefined
}

// Get todos API

app.get('/todos/', async (request, response) => {
  let getTodosQuery = null
  const {status, priority, search_q = ''} = request.query

  switch (true) {
    case hasPriorityProperty(request.query) && hasStatusProperty(request.query):
      getTodosQuery = `
        SELECT 
          *
        FROM
          todo
        WHERE
          todo LIKE '%${search_q}%' AND
          priority='${priority}' AND
          status='${status}'`
      break
    case hasStatusProperty(request.query):
      getTodosQuery = `
        SELECT 
          *
        FROM
          todo
        WHERE
          todo LIKE '%${search_q}%' AND
          status='${status}'`
      break
    case hasPriorityProperty(request.query):
      getTodosQuery = `
        SELECT 
          *
        FROM
          todo
        WHERE
          todo LIKE '%${search_q}%' AND
          priority='${priority}'`
      break
    default:
      getTodosQuery = `
        SELECT 
          *
        FROM
          todo
        WHERE
          todo LIKE '%${search_q}%'`
      break
  }

  const database = await db.all(getTodosQuery)
  response.send(database)
})

// Get todo API

app.get('/todos/:todoId', async (request, response) => {
  const {todoId} = request.params
  const getTodoQuery = `
    SELECT 
      *
    FROM
      todo
    WHERE
      id=${todoId}`

  const todoObject = await db.get(getTodoQuery)
  response.send(todoObject)
})

// Create todo API

app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status} = request.body
  const postTodoQuery = `
    INSERT INTO
      todo (id, todo, priority, status)
      VALUES (
        ${id},
        '${todo}',
        '${priority}',
        '${status}'
      );`

  await db.run(postTodoQuery)
  response.send('Todo Successfully Added')
})

// Update todo API

app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const getPreviousValues = `
    SELECT
      *
    FROM
      todo
    WHERE 
      id=${todoId};`
  const previousValues = await db.get(getPreviousValues)

  const {status, priority, todo} = request.body
  let updateTodoQuery = null
  let updateColumn = null

  switch (true) {
    case status !== undefined:
      updateColumn = 'Status'
      updateTodoQuery = `
        UPDATE
          todo
        SET
          todo='${previousValues.todo}',
          priority='${previousValues.priority}',
          status='${status}'
        WHERE
          id=${todoId}`
      break
    case priority !== undefined:
      updateColumn = 'Priority'
      updateTodoQuery = `
        UPDATE
          todo
        SET
          todo='${previousValues.todo}',
          priority='${priority}',
          status='${previousValues.status}'
        WHERE
          id=${todoId}`
      break
    case todo !== undefined:
      updateColumn = 'Todo'
      updateTodoQuery = `
        UPDATE
          todo
        SET
          todo='${todo}',
          priority='${previousValues.priority}',
          status='${previousValues.status}'
        WHERE
          id=${todoId}`
  }

  await db.run(updateTodoQuery)
  response.send(`${updateColumn} Updated`)
})

// Delete todo API

app.delete('/todos/:todoId', async (request, response) => {
  const {todoId} = request.params
  const deleteTodoQuery = `
    DELETE FROM
      todo
    WHERE
      id=${todoId}`

  await db.run(deleteTodoQuery)
  response.send('Todo Deleted')
})

module.exports = app
