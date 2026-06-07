const API_BASE_URL = 'https://smart-notes-api-h82s.onrender.com/api';

// App State Management
const token = () => localStorage.getItem('token');
const id = () => localStorage.getItem('id');
// var n = () => localStorage.getItem('n');




document.addEventListener('DOMContentLoaded', () => {
    if (token()) {
        showDashboard();
    }
});

function toggleAuth() {
    document.getElementById('login-form').classList.toggle('hidden');
    document.getElementById('signup-form').classList.toggle('hidden');
}

function setButtonLoading(buttonSelector, isLoading, originalText) {
    const btn = document.querySelector(buttonSelector);
    if (isLoading) {
        btn.disabled = true;
        btn.innerText = 'Connecting to AI...';
        btn.classList.add('loading');
    } else {
        btn.disabled = false;
        btn.innerText = originalText;
        btn.classList.remove('loading');
    }
}

async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    setButtonLoading('#login-form button', true, 'Login');

    const formData = new URLSearchParams();
    formData.append('email', email);
    formData.append('password', password);

    try {
        const response = await fetch(`${API_BASE_URL}/user/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData,
            signal: AbortSignal.timeout(60000) // 60s timeout for Render wake-up
        });

        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('token', data.token);
            localStorage.setItem('email', email);
            showDashboard();
            // data = await JSON.stringify(data)
            localStorage.setItem('id', data.user.id);
            // console.log(data)
            console.log(`Login successful`);
            // console.log(token)
            // console.log(id)
        } else {
            await handleApiError(response, 'Login failed');
        }
    } catch (err) {
        alert(`Connection Error: The server might be waking up. Please try again in 30 seconds. (${err.message})`);
    } finally {
        setButtonLoading('#login-form button', false, 'Login');
    }
}

async function handleSignup() {
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    setButtonLoading('#signup-form button', true, 'Register');

    try {
        const response = await fetch(`${API_BASE_URL}/user/sign-up`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            signal: AbortSignal.timeout(60000)
        });

        if (response.ok) {
            alert('Account created! Please login.');
            toggleAuth();
        } else {
            await handleApiError(response, 'Signup failed');
        }
    } catch (err) {
        alert(`Connection Error: The server might be waking up. Please try again. (${err.message})`);
    } finally {
        setButtonLoading('#signup-form button', false, 'Register');
    }
}

async function handleApiError(response, context) {
    const contentType = response.headers.get("content-type");
    const errorMessage = (contentType && contentType.includes("application/json")) 
        ? (await response.json()).detail 
        : `Error ${response.status}: ${response.statusText}`;
    alert(`${context}: ${errorMessage}`);
}

function handleLogout() {
    localStorage.removeItem('token');
    location.reload();
}

async function showDashboard() {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('profile-section').classList.add('hidden');
    document.getElementById('dashboard-section').classList.remove('hidden');
    await fetchNotes(id(), token());
}

function showProfile() {
    document.getElementById('dashboard-section').classList.add('hidden');
    document.getElementById('profile-section').classList.remove('hidden');
    
    // Populate profile data
    document.getElementById('profile-id').innerText = id() || 'Guest';
    document.getElementById('profile-email').innerText = localStorage.getItem('email') || 'Not available';
}

function hideProfile() {
    showDashboard();
}

async function fetchNotes(id, token) {
    // console.log("In the Fetch Notes Function")
    if(id != null || token != null){
        // console.log("I am in the conditional inside the fetch notes function")
        try{
            const response = await fetch(`${API_BASE_URL}/notes/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const notes = await response.json();
            // console.log(notes)
            if(notes){
                renderNotes(notes);
            }
        }
        catch(err){
            console.log("Error fetching notes:", err);
        }
    }
}

function renderNotes(notes) {
    const list = document.getElementById('notes-list');
    list.innerHTML = '';
    // console.log(id())
    // console.log(token())
    if(notes){
        if(notes.length != 0){
             notes.notes.forEach(note => {
                const card = document.createElement('div');
                card.className = 'note-card';
                // card.id = note.id;
                card.innerHTML = `
                    <h3 contenteditable="true">${note.title}</h3>
                    <p contenteditable="true">${note.content}</p>
                    <div class="note-actions">
                        <button class="btn-save" onclick="saveEditedNote('${note._id}', this.parentElement.parentElement)">Save Changes</button>
                        <button class="btn-delete" id=${note._id} onclick="deleteNote(this)">Delete</button>
                    </div>
                `;
                list.appendChild(card);
            });
        }
    }  
    else{
        list.innerHTML = '<p>No notes found. Create your first note!</p>';
    } 
}

async function saveEditedNote(noteId, card) {
    const title = card.querySelector('h3').innerText;
    const content = card.querySelector('p').innerText;
    const saveBtn = card.querySelector('.btn-save');
    
    const originalText = saveBtn.innerText;
    saveBtn.innerText = 'Saving...';
    saveBtn.disabled = true;

    try {
        const response = await fetch(`${API_BASE_URL}/notes/${id()}/${noteId}`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token()}` 
            },
            body: JSON.stringify({ title, content })
        });

        if (response.ok) {
            saveBtn.innerText = 'Saved!';
            setTimeout(() => {
                saveBtn.innerText = originalText;
                saveBtn.disabled = false;
            }, 2000);
        }
    } catch (err) {
        console.error("Error updating note:", err);
        saveBtn.innerText = 'Error';
        saveBtn.disabled = false;
    }
}

async function createNote() {
    const uploadType = document.getElementById('upload_type').value;
    const title = document.getElementById('note-title').value;
    const studyMode = document.getElementById('studyMode').value;
    var extraUrl, bodyBody, contentType;
    const forms = new FormData();

    switch(uploadType){
        case 'text':
            const texti = document.getElementById('text').value;
            extraUrl = 'text';
            console.log("This is the text: ", texti)
            bodyBody = { text:texti, studyMode };
            contentType = 'application/json';
            break;
        case 'document':
            const documents = document.getElementById('document').files[0];    
            extraUrl = 'document';
            console.log("This is the document: ", documents);
            forms.append('file', documents);
            forms.append('studyMode', studyMode);
            
            break;
        case 'audio':
            const audio = document.getElementById('audio').files[0];
            extraUrl = 'audio';
            forms.append('file', audio);
            forms.append('studyMode', studyMode);
            
            break;
        case 'link':
            const url = document.getElementById('link').value;
            extraUrl = 'link';
            bodyBody = { url, studyMode };
            contentType = 'application/json';
            break;
        default:
            break;
    }
    if(contentType == null){
        const response = await fetch(`${API_BASE_URL}/notes/generate/${extraUrl}`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${token()}`
            },
            body: forms
        });}
    else {
        const response = await fetch(`${API_BASE_URL}/notes/generate/${extraUrl}`, {
        method: 'POST',
        headers: { 
            'Content-Type': contentType,
            'Authorization': `Bearer ${token()}`
        },
        body: JSON.stringify(bodyBody)
    });
}
    const data = await response.json();
    console.assert(data, "No data received from the server");
    // console.log("This is the data received from the server: ", data)
    console.log("This is the body: ", bodyBody ?? forms)

    document.getElementById('note-title').value = '';
    document.getElementById('dynamic_input').innerHTML = '';
    fetchNotes(id(), token());
}

async function deleteNote(data) {
    console.log(id())
    note_id = data.id
    if (confirm('Are you sure?')) {
        console.log("This is the ID : ",note_id)
        await fetch(`${API_BASE_URL}/notes/${id()}/${note_id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token()}` }
        });
        fetchNotes(id(), token());
    }
}

function changeUI(choices){
    const input_space = document.getElementById('dynamic_input');
    const name = document.createElement('input')
    const label = document.createElement('label')
    const span = document.createElement('span')
    label.for= "file-upload"
    label.className = "custom-file-upload"
    span.id = "placeholder-text"
    span.innerText = `Choose your ${choices}...`
    console.log("I am here")
    try{    
        switch (choices) {
            case 'text':
                name.type = "text"
                name.placeholder = "Input your text here"
                name.id = "text"
                break;
            case 'document':
                name.type = "file"
                name.placeholder = ""
                name.id = "document"
                // name.id = "file_upload"
                break;
            case 'audio':
                name.type = "file"
                name.placeholder = "Search for your Audio Here"
                name.id = "audio"
                // name.id = "file_upload"
                break;
            case 'link':
                name.type = "text"
                name.placeholder = "Input your link here"
                name.id = "link"
                break;
            default:
                break;
        }
    }
    catch(err){
        console.log("Amebo")
    }
    finally{
        input_space.innerHTML = ""
        if(choices === "document" || choices === "audio"){
            label.appendChild(span)
            label.appendChild(name)
            input_space.appendChild(label)
        }
        else{
            input_space.appendChild(name)
        }
    }
}
