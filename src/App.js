import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import raceData from './raceData.json';

function App() {
  const [currentPrediction, setCurrentPrediction] = useState([]);
  const [slotContents, setSlotContents] = useState([[], [], []]);
  const [stoppedSlots, setStoppedSlots] = useState([false, false, false]);
  const intervalRef = useRef(null);
  const [isRunning, setIsRunning] = useState(false);
  
  // レース選択状態
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedVenue, setSelectedVenue] = useState('');
  const [selectedRace, setSelectedRace] = useState('');
  const [horses, setHorses] = useState([]);

  // 選択可能な開催場所を取得
  const availableVenues = raceData.venues.filter(venue => venue.dateId === selectedDate);
  
  // 選択可能なレースを取得
  const availableRaces = raceData.races.filter(race => race.venueId === selectedVenue);

  // 日付選択時の処理
  const handleDateChange = (dateId) => {
    setSelectedDate(dateId);
    setSelectedVenue('');
    setSelectedRace('');
    setHorses([]);
    setSlotContents([[], [], []]);
    resetPrediction();
  };

  // 開催場所選択時の処理
  const handleVenueChange = (venueId) => {
    setSelectedVenue(venueId);
    setSelectedRace('');
    setHorses([]);
    setSlotContents([[], [], []]);
    resetPrediction();
  };

  // レース選択時の処理
  const handleRaceChange = (raceId) => {
    const race = raceData.races.find(r => r.id === raceId);
    if (race) {
      setSelectedRace(raceId);
      setHorses(race.horses);
      // デフォルト表示：先頭3頭をスロットにセット
      setSlotContents([
        race.horses[0] ? [race.horses[0]] : [],
        race.horses[1] ? [race.horses[1]] : [],
        race.horses[2] ? [race.horses[2]] : []
      ]);
      resetPrediction();
    }
  };

  // リールを回す（開始後、停止していない列のみ）
  useEffect(() => {
    // すべて停止、未開始、または馬未設定なら停止
    if (stoppedSlots.every(Boolean) || !isRunning || horses.length === 0) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    if (!intervalRef.current) {
      intervalRef.current = setInterval(() => {
        setSlotContents(prev => {
          const newContents = [...prev];
          const usedHorses = new Set();
          
          // 既に確定している馬を除外
          for (let i = 0; i < 3; i++) {
            if (stoppedSlots[i] && currentPrediction[i]) {
              usedHorses.add(currentPrediction[i].id);
            }
          }
          
          // 停止していない列の馬名を更新
          for (let i = 0; i < 3; i++) {
            if (!stoppedSlots[i]) {
              // 使用可能な馬のみをフィルタリング
              const availableHorses = horses.filter(horse => !usedHorses.has(horse.id));
              if (availableHorses.length > 0) {
                const shuffled = [...availableHorses].sort(() => Math.random() - 0.5);
                newContents[i] = [shuffled[0]];
                usedHorses.add(shuffled[0].id); // この列で使用した馬を記録
              }
            }
          }
          return newContents;
        });
      }, 100);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [stoppedSlots, currentPrediction, isRunning, horses]);

  // すべて停止になったら自動的に回転を停止
  useEffect(() => {
    if (stoppedSlots.every(Boolean)) {
      setIsRunning(false);
    }
  }, [stoppedSlots]);

  // ボタン押下でその列を停止（現在表示されている馬で確定）
  const stopSlot = (slotIndex) => {
    if (stoppedSlots[slotIndex]) return;
    const currentHorse = slotContents[slotIndex]?.[0];
    if (!currentHorse) return;

    setCurrentPrediction(prev => {
      const next = [...prev];
      next[slotIndex] = currentHorse;
      return next;
    });

    setStoppedSlots(prev => {
      const next = [...prev];
      next[slotIndex] = true;
      return next;
    });
  };

  const startSlot = () => {
    setCurrentPrediction([]);
    setStoppedSlots([false, false, false]);
    setIsRunning(true);
  };

  const resetPrediction = () => {
    setCurrentPrediction([]);
    setStoppedSlots([false, false, false]);
    setIsRunning(false);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🏇🎰 3連単予想</h1>
      </header>
      
      <main className="App-main">
        {/* レース選択セクション */}
        <div className="race-selection-section">
          <div className="race-selection">
            <div className="selection-group">
              <label htmlFor="date-select">日付:</label>
              <select 
                id="date-select" 
                value={selectedDate} 
                onChange={(e) => handleDateChange(e.target.value)}
              >
                <option value="">日付を選択してください</option>
                {raceData.dates.map(date => (
                  <option key={date.id} value={date.id}>
                    {date.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="selection-group">
              <label htmlFor="venue-select">場所:</label>
              <select 
                id="venue-select" 
                value={selectedVenue} 
                onChange={(e) => handleVenueChange(e.target.value)}
                disabled={!selectedDate}
              >
                <option value="">場所を選択してください</option>
                {availableVenues.map(venue => (
                  <option key={venue.id} value={venue.id}>
                    {venue.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="selection-group">
              <label htmlFor="race-select">レース:</label>
              <select 
                id="race-select" 
                value={selectedRace} 
                onChange={(e) => handleRaceChange(e.target.value)}
                disabled={!selectedVenue}
              >
                <option value="">レースを選択してください</option>
                {availableRaces.map(race => (
                  <option key={race.id} value={race.id}>
                    {race.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* パチスロ風予想セクション */}
        <div className="slot-section">
          <div className="slot-machine">
            <div className="slot-display">
              {[0, 1, 2].map(index => (
                <div key={index} className={`slot-reel`}>
                  {slotContents[index].length > 0 ? (
                    <div className="horse-slot">
                      <div className="slot-number">{slotContents[index][0].number}番</div>
                      <div className="slot-name">{slotContents[index][0].name}</div>
                      <div className="slot-gate">枠{slotContents[index][0].gate}</div>
                    </div>
                  ) : (
                    <div className="slot-placeholder">
                      <div className="slot-question">?</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            <div className="slot-buttons-row">
              <div className="slot-buttons-left">
                <button 
                  onClick={startSlot} 
                  className="start-button"
                  disabled={isRunning || horses.length === 0}
                >
                  START
                </button>
              </div>
              <div className="slot-buttons">
                {[0, 1, 2].map(index => (
                  <button
                    key={index}
                    className={`slot-button ${stoppedSlots[index] ? 'stopped' : ''}`}
                    onClick={() => stopSlot(index)}
                    disabled={stoppedSlots[index]}
                  >
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
