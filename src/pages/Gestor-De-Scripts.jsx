// src/pages/Gestor-De-Scripts.jsx

import React, { useState, useEffect } from 'react';
import './Gestor-De-Scripts.css';

// URL de nuestra API. Es una buena práctica definirla como una constante.
const API_URL = 'http://localhost:5000/api/informes';

function GestorDeScripts() {
  const [savedReports, setSavedReports] = useState([]);
  const [currentReport, setCurrentReport] = useState(null);
  const [reportName, setReportName] = useState('');
  const [fields, setFields] = useState([]);
  const [script, setScript] = useState('');

  // ✅ NUEVO: useEffect para cargar los informes desde el backend al iniciar el componente.
  useEffect(() => {
    fetch(API_URL)
      .then(response => response.json())
      .then(data => setSavedReports(data))
      .catch(error => console.error("Error al cargar informes:", error));
  }, []); // El array vacío [] asegura que esto se ejecute solo una vez, al montar el componente.

  // Función para parsear los campos (esta no cambia)
  function parseFieldsFromSQL(sql) {
    // ... tu lógica de parseo existente va aquí ...
    // La dejé colapsada por brevedad, pero mantené tu función original.
    const cleanSQL = sql.replace(/\n/g, ' ').replace(/\s+/g, ' ');
    const clauseRegex = /\b(where|on|having)\b\s+([^;]*)/gi;
    let match;
    let fields = [];
    while ((match = clauseRegex.exec(cleanSQL)) !== null) {
      const conditions = match[2].split(/\band\b|\bor\b/gi);
      conditions.forEach(cond => {
        const condMatch = cond.match(/([a-zA-Z0-9_\.`"]+)\s*(=|<|>|<=|>=|<>|!=|like|in|between)\s*([^\s,)\(]+)/i);
        if (condMatch) {
          fields.push({
            column: condMatch[1].replace(/[`"]/g, '').trim(),
            operator: condMatch[2].toUpperCase(),
            value: condMatch[3],
            label: ""
          });
        }
        const paramMatch = cond.match(/([:@][a-zA-Z0-9_]+)/g);
        if (paramMatch) {
          paramMatch.forEach(param => {
            fields.push({
              column: param,
              operator: 'PARAM',
              value: '',
              label: ''
            });
          });
        }
      });
    }
    const unique = [];
    fields.forEach(f => {
      if (!unique.some(u => u.column === f.column && u.operator === f.operator && u.value === f.value)) {
        unique.push(f);
      }
    });
    return unique;
  }

  useEffect(() => {
    const detectedFields = parseFieldsFromSQL(script);
    setFields(detectedFields);
  }, [script]);


  // ✅ ACTUALIZADO: La función de guardar ahora se comunica con la API.
  const handleSaveReport = () => {
    if (!reportName) {
      alert('Por favor, dale un nombre a tu informe.');
      return;
    }

    const reportData = {
      name: reportName,
      fields: fields,
      script: script,
    };

    // Si estamos editando (currentReport tiene un id), usamos PUT. Si no, usamos POST.
    const isEditing = currentReport && currentReport.id;
    const url = isEditing ? `${API_URL}/${currentReport.id}` : API_URL;
    const method = isEditing ? 'PUT' : 'POST';

    fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportData),
    })
    .then(response => response.json())
    .then(savedReport => {
      if (isEditing) {
        // Actualizamos el informe en la lista del frontend
        setSavedReports(savedReports.map(r => r.id === savedReport.id ? savedReport : r));
      } else {
        // Agregamos el nuevo informe a la lista del frontend
        setSavedReports([...savedReports, savedReport]);
      }
      // Limpiamos el formulario
      resetForm();
    })
    .catch(error => console.error("Error al guardar el informe:", error));
  };
  
  // ✅ ACTUALIZADO: La función de eliminar ahora se comunica con la API.
  const handleDeleteReport = (reportId) => {
    fetch(`${API_URL}/${reportId}`, {
      method: 'DELETE',
    })
    .then(response => {
      if (response.ok) {
        // Si se eliminó en el backend, lo quitamos de la lista en el frontend.
        setSavedReports(savedReports.filter(report => report.id !== reportId));
      }
    })
    .catch(error => console.error("Error al eliminar el informe:", error));
  };
  
  // La función de editar no necesita llamar a la API, solo prepara el formulario.
  const handleEditReport = (reportId) => {
    const reportToEdit = savedReports.find(r => r.id === reportId);
    if (reportToEdit) {
      setCurrentReport(reportToEdit);
      setReportName(reportToEdit.name);
      setFields(reportToEdit.fields);
      setScript(reportToEdit.script || '');
    }
  };

  const resetForm = () => {
    setCurrentReport(null);
    setScript('');
    setFields([]);
    setReportName('');
  }

  const openQueryBuilder = () => {
    setCurrentReport({}); // Usamos un objeto vacío para indicar que es un nuevo informe
    setReportName('');
    setFields([]);
    setScript('');
  };

  const handleFieldLabelChange = (index, value) => {
    const newFields = [...fields];
    newFields[index].label = value;
    setFields(newFields);
  };

  // El return con el JSX (la parte visual) no necesita grandes cambios.
  return (
    <div className="main-container">
      <div id="sidebar">
        <h2>Informes</h2>
        <ul id="report-list">
          {savedReports.map(report => (
            <li key={report.id}>
              <span>{report.name}</span>
              <div className="report-actions">
                <button className="edit-btn" onClick={() => handleEditReport(report.id)}>✏️</button>
                <button className="delete-btn" onClick={() => handleDeleteReport(report.id)}>🗑️</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="sidebar-buttons">
          <button id="add-report-button" onClick={openQueryBuilder}>Agregar Informe</button>
        </div>
      </div>

      <div id="main-content">
        {currentReport && (
          <div className="query-builder">
            <textarea
              value={script}
              onChange={e => setScript(e.target.value)}
              placeholder="Pega aquí tu script SQL..."
              style={{ width: "100%", minHeight: "120px", marginBottom: "15px", fontFamily: "monospace", fontSize: "15px", borderRadius: "5px", border: "1px solid #ccc", padding: "10px" }}
            />
            <div id="fields-container">
              {fields.length > 0 && <h4>Campos detectados:</h4>}
              {fields.map((field, index) => (
                <div className="field-row" key={index}>
                  <span className="field-number">{index + 1}</span>
                  <input type="text" className="column-name" value={field.column} disabled />
                  <span className="equals">{field.operator}</span>
                  <input type="text" className="value" value={field.value} disabled style={{ width: "80px" }}/>
                  <input type="text" className="label-name" placeholder="Etiqueta (opcional)" value={field.label || ''} onChange={e => handleFieldLabelChange(index, e.target.value)} />
                </div>
              ))}
            </div>
            <div className="footer-actions">
              <input type="text" id="report-name" placeholder="Nombre del Informe" value={reportName} onChange={(e) => setReportName(e.target.value)} />
              <button id="save-button" onClick={handleSaveReport}>Guardar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GestorDeScripts;