const API_BASE = 'http://127.0.0.1:8000/api';
let token = localStorage.getItem('token');

// Limpiar token si está vacío o es inválido
if (!token || token === 'null' || token === 'undefined') {
    localStorage.removeItem('token');
    token = null;
}

window.onload = () => {
    console.log('Token actual:', token);
    if (token) {
        loadApp();
    }
};

const showError = (elementId, message) => {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.classList.remove('d-none');
};

const hideError = (elementId) => {
    document.getElementById(elementId).classList.add('d-none');
};

const login = async () => {
    hideError('login-error');
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    
    console.log('Username:', username);
    console.log('Password:', password);
    
    if (!username || !password) {
        showError('login-error', 'Por favor completa todos los campos');
        return;
    }

    console.log('Intentando login con:', username);
    
    const payload = { username, password };
    console.log('Payload:', JSON.stringify(payload));
    
    try {
        const res = await fetch(`${API_BASE}/auth/login/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        console.log('Response status:', res.status);
        const data = await res.json();
        console.log('Response data:', data);
        
        if (res.ok) {
            token = data.token;
            localStorage.setItem('token', token);
            console.log('Token guardado:', token);
            loadApp();
        } else {
            const msg = data.detail || data.non_field_errors?.[0] || 'Credenciales inválidas';
            showError('login-error', msg);
        }
    } catch (e) {
        console.error('Error:', e);
        showError('login-error', 'Error de conexión con el servidor');
    }
};

const register = async () => {
    hideError('register-error');
    const firstName = document.getElementById('register-first-name').value.trim();
    const lastName = document.getElementById('register-last-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const phone = document.getElementById('register-phone').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;

    // Validaciones frontend
    if (!firstName || !lastName || !email || !phone || !password || !confirmPassword) {
        showError('register-error', 'Por favor completa todos los campos');
        return;
    }
    if (password.length < 1) {
        showError('register-error', 'La contraseña no puede estar vacía');
        return;
    }
    if (password !== confirmPassword) {
        showError('register-error', 'Las contraseñas no coinciden');
        return;
    }

    console.log('Intentando registro con email:', email);
    
    try {
        const res = await fetch(`${API_BASE}/auth/register/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: email.split('@')[0] + '_' + Date.now().toString().slice(-4), // Generar username único
                email,
                first_name: firstName,
                last_name: lastName,
                phone,
                password,
                confirm_password: confirmPassword
            })
        });
        console.log('Register response status:', res.status);
        const data = await res.json();
        console.log('Register response data:', data);
        
        if (res.ok) {
            // Mostrar confirmación de éxito
            document.getElementById('register-error').classList.add('d-none');
            const successEl = document.getElementById('register-success');
            successEl.classList.remove('d-none');
            
            // Guardar token y cargar app después de 1.5 segundos
            token = data.token;
            localStorage.setItem('token', token);
            setTimeout(() => loadApp(), 1500);
        } else {
            let msg = 'Error en el registro';
            if (data.email) msg = 'Este correo ya está registrado';
            else if (data.username) msg = 'Nombre de usuario no válido';
            else if (data.password) msg = data.password[0];
            else if (data.detail) msg = data.detail;
            else if (data.non_field_errors) msg = data.non_field_errors[0];
            console.log('Error registro:', data);
            showError('register-error', msg);
        }
    } catch (e) {
        console.error('Error:', e);
        showError('register-error', 'Error de conexión con el servidor');
    }
};

const loadApp = async () => {
    console.log('Cargando app con token:', token);
    
    if (!token) {
        console.log('No hay token, mostrando sección de auth');
        document.getElementById('auth-section').style.display = 'block';
        document.getElementById('app-section').style.display = 'none';
        return;
    }
    
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('app-section').style.display = 'block';
    
    try {
        const profileRes = await fetch(`${API_BASE}/auth/profile/`, {
            headers: { 'Authorization': `Token ${token}` }
        });
        
        console.log('Profile response:', profileRes.status);
        
        if (!profileRes.ok) {
            console.log('Token inválido, cerrando sesión');
            logout();
            return;
        }
        
        const profile = await profileRes.json();
        document.getElementById('username').textContent = profile.first_name || profile.username;

        const servicesRes = await fetch(`${API_BASE}/services/`);
        const services = await servicesRes.json();
        document.getElementById('services-list').innerHTML = services.map(s => 
            `<li class="list-group-item">${s.name} - $${s.price}</li>`
        ).join('');
    } catch (e) {
        console.error('Error cargando datos:', e);
    }
};

const logout = () => {
    localStorage.removeItem('token');
    token = null;
    document.getElementById('auth-section').style.display = 'block';
    document.getElementById('app-section').style.display = 'none';
    // Resetear formularios
    document.getElementById('register-success').classList.add('d-none');
    hideError('register-error');
    hideError('login-error');
};
