import './App.css';
import Header from './Components/Header/Header';
import HomePage from './Components/HomePage/HomePage';

function App() {
    return (
        <div>
            <header>
                <Header />
            </header>

            <main className="main">
                <HomePage />
            </main>
        </div>
    );
}

export default App;
