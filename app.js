const express = require('express')
const app = express()
const PORT = 8080

app.use(express.json())

let careNotes = [
  { id: 1, plantId: 1, note: "Needs water every 2 weeks." },
  { id: 2, plantId: 1, note: "Tolerates low light well." },
  { id: 3, plantId: 3, note: "Loves humidity." },
];

let nextNoteId = 4;

let plants = [
  { id: 1, name: "Snake Plant", type: "Succulent", sunlight: "Low", watered: true },
  { id: 2, name: "Pothos", type: "Vine", sunlight: "Medium", watered: false },
  { id: 3, name: "Monstera", type: "Tropical", sunlight: "Medium", watered: true },
  { id: 4, name: "Cactus", type: "Succulent", sunlight: "High", watered: false },
];

let nextId = 5;

//logging middleware
// Explain: if this middleware were placed below the routes instead of above, it would
// never actually run for successful requests — Express matches routes top to bottom
// and stops once a route sends a response, so the logger would never be reached.
function logger(req, res, next){
    console.log(req.method, req.url);
    next();
}
app.use(logger);
//"When someone asks for /api/plants, check if they also asked for a specific type in the URL. 
// If they did, send back only the plants matching that type. If they didn't, just send back 
// everything."


app.get('/api/plants', (request, response, next) => {
    try{
        //console.log(thisVariableDoesNotExist) //temporaty test for error
        const plantType = request.query.type

        if(plantType){
            const filteredPlants = plants.filter((pl) => pl.type === plantType)
            return response.json(filteredPlants)
        }
        response.json(plants)
    }catch(error) {
        next(error)
    }
})

app.get('/api/plants/:id', async (request, response, next) => {
    try{
        //req.params.id is always a string. and we need to wrap it in Number()
        //to change that string for eg"3" to 3, into number so that it can 
        //compare with a plant's id.
        const id = Number(request.params.id)
        const singlePlant = plants.find((pl) => pl.id === id )

        await new Promise((resolve) => setTimeout(resolve, 500))
        // Explain: without await, the delay Promise would still start, but the code wouldn't
        // pause for it — execution would move straight to the next line immediately. The route
        // would respond right away, before the 500ms actually finished, defeating the purpose
        // of simulating a slow server.
        if(!singlePlant){
            return response.status(404).json({msg: 'no plant found!'})
        }
        response.json(singlePlant)
    }catch (error) {
        next(error)
    }
})
//validation middleware
function checkPlantInfo(req, res, next){
    const{ name, type} = req.body

    if(!name || !type){
        return res.status(400).json({msg: "name and type are required!"})
    }
    next()
}
//post
app.post('/api/plants' , checkPlantInfo, (request, response, next) => {
    try{
        const newPlantInfo = request.body

        const newPlant ={
            id: nextId,
            name: newPlantInfo.name,
            type: newPlantInfo.type,
            sunlight: newPlantInfo.sunlight,
            watered: newPlantInfo.watered,
        }
        nextId++

        plants.push(newPlant)
        response.status(201).json(plants)
    }catch(error){
        next(error)
    }
})

//patch
app.patch('/api/plants/:id', (request, response, next) => {
    try{
        const id = Number(request.params.id)
        const singlePlant = plants.find((pl) => pl.id === id)

        if(!singlePlant){
            return response.status(404).json({msg: 'no plant found!'})
        }

        Object.assign(singlePlant, request.body)
        response.json(singlePlant)
    }   catch(error){
        next(error)
    }
})

//delete
app.delete('/api/plants/:id', (request,response, next) => {
    try{
        const id = Number(request.params.id)
        const indexToDelete = plants.findIndex((pl) => pl.id === id)

        if(indexToDelete === -1){
            return response.status(404).json({msg: 'no plant found!'})
        }
        plants.splice(indexToDelete, 1);
        response.sendStatus(204);
    }catch(err){
        next(err);
    }
});
// Explain: 404 means "the thing you asked for doesn't exist" — used when no plant
// matches the given id. 204 means "success, but there's nothing to send back" — used
// after a successful delete, since the deleted item no longer exists to return.

// nested routes --------------------------------------

//find all care notes
app.get('/api/plants/:plantId/notes', (request, response, next) =>{
    try{
        const plantId = Number(request.params.plantId)
        const plantNotes = careNotes.filter((note) => note.plantId === plantId)

        if(plantNotes.length === 0){
            return response.status(404).json({msg: 'no plant found!'})
        }
        response.json(plantNotes)
    }catch(err){
        next(err);
    }
})

//make a new note from req.body
app.post('/api/plants/:plantId/notes', (request, response, next) => {
    try{
        const newNoteInfo = request.body

        const newNotePlant = {
            id : nextNoteId,
            plantId : Number(request.params.plantId),
            note : newNoteInfo.note
        }
        nextNoteId++
        careNotes.push(newNotePlant)
        response.status(201).json(newNotePlant)
    }catch(err){
        next(err);
    }
})

//deleting the note
app.delete('/api/notes/:id', (request, response, next) => {
    try{
        const id = Number(request.params.id)
        const indexToDelete = careNotes.findIndex((note) => note.id === id)

        if(indexToDelete === -1){
            return response.status(404).json({ msg: 'could not find the note'});
        }

        careNotes.splice(indexToDelete, 1);
        response.sendStatus(204);
    }catch (error){
        next(error)
    }
})
// Explain: This route starts with /api/notes instead of /api/plants because a note's
// own id is already unique on its own — once you have it, you don't need the plantId
// to find or delete it. Nesting under /api/plants/:plantId is only necessary when a
// route needs the parent's context to know WHICH subset of data to work with (like
// "give me all notes for THIS plant"). Deleting by the note's own id doesn't need
// that context, so it makes sense as its own flat, top-level route.

//error middleware
app.use((error, request, response, next) => {
    console.error(error);
    response.sendStatus(500);
})

//app server
app.listen(PORT, () => {
    console.log('starting express server on PORT', PORT)
})

//part4
// Part 4 — Before We Talk About Databases

// Explain: When you stop and restart `node app.js`, the `plants` array goes back to
// its original 4 starter items — anything you added, deleted, or changed during that
// session is gone. This happens because `plants` only exists in your computer's RAM
// while the Node process is running. It's a regular JS variable, not saved to disk
// anywhere. Stopping the process wipes that memory; starting it again just re-runs
// the file from the top, recreating `plants` fresh from the hardcoded starter data.

// Explain: Yes, two people hitting your API from two different computers would see
// the SAME list of plants — as long as they're both talking to the same running
// server process. There's only ONE `plants` array, sitting in the memory of the one
// Node process serving requests, and every request from anyone, from anywhere, reads
// and writes that same shared array. This is also why concurrent edits from different
// people could potentially conflict or overwrite each other.

// Explain: For data to survive a restart, it has to live somewhere OTHER than the
// memory of the running Node process — somewhere that still exists after `node app.js`
// exits, like a file on disk or a real database. That storage needs to be durable
// (survives the process stopping) and structured in a way a brand new process can
// read back on startup. That's exactly the job a real database does.