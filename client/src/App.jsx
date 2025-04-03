import './App.css';
import Header from './Components/Header/Header';
import HomePage from './Components/HomePage/HomePage';
import Chatbot from './utils/Chatbot/Chatbot';

function App() {
    return (
        <div>
            <header>
                <Header />
            </header>

            <main className="main">
                <HomePage />
            </main>

            <Chatbot />
        </div>
    );
}

export default App;
