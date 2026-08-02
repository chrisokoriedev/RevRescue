document.addEventListener('DOMContentLoaded', () => {
  const scenarioSelect = document.getElementById('scenarioSelect');
  const customerNameInput = document.getElementById('customerNameInput');
  const companyNameInput = document.getElementById('companyNameInput');
  const mrrInput = document.getElementById('mrrInput');
  const promptPreviewBox = document.getElementById('promptPreviewBox');
  const mockCallForm = document.getElementById('mockCallForm');
  const triggerBtn = document.getElementById('triggerBtn');

  // Load Prompt Preview
  async function updatePromptPreview() {
    try {
      const res = await fetch('/api/preview-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: scenarioSelect.value,
          customerName: customerNameInput.value,
          companyName: companyNameInput.value,
          mrr: mrrInput.value,
          planName: 'Enterprise SaaS'
        })
      });
      const data = await res.json();
      promptPreviewBox.innerText = data.prompt || 'No prompt generated.';
    } catch (err) {
      promptPreviewBox.innerText = 'Error loading prompt preview.';
    }
  }

  // Event Listeners for live prompt updates
  [scenarioSelect, customerNameInput, companyNameInput, mrrInput].forEach(el => {
    el.addEventListener('input', updatePromptPreview);
    el.addEventListener('change', updatePromptPreview);
  });
  updatePromptPreview();

  // Fetch Dashboard Metrics & Logs
  window.fetchData = async function() {
    try {
      // 1. Fetch Metrics
      const metricsRes = await fetch('/api/metrics');
      const metrics = await metricsRes.json();

      document.getElementById('recoveredRevenue').innerText = `$${(metrics.recoveredRevenue || 0).toLocaleString()}`;
      document.getElementById('totalCalls').innerText = metrics.totalCalls || 0;
      document.getElementById('conversionRate').innerText = `${metrics.conversionRate || 0}%`;
      document.getElementById('activeCalls').innerText = metrics.activeCalls || 0;

      // 2. Fetch Logs
      const logsRes = await fetch('/api/logs');
      const logs = await logsRes.json();
      document.getElementById('logCountBadge').innerText = `${logs.length} records`;

      const tbody = document.getElementById('logsTableBody');
      if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No call logs registered yet.</td></tr>';
        return;
      }

      tbody.innerHTML = logs.map(log => `
        <tr>
          <td>
            <strong>${escapeHtml(log.customerName)}</strong><br>
            <small style="color: #94a3b8">${escapeHtml(log.companyName)}</small>
          </td>
          <td>
            <span style="font-size: 13px; font-weight: 600">
              ${log.scenario === 'payment_failed' ? '⚠️ Payment Failed' : '🛑 Subscription Canceled'}
            </span>
          </td>
          <td><strong>$${log.mrr}</strong></td>
          <td>
            <span class="status-badge status-${log.status}">
              ${log.status.replace('_', ' ')}
            </span>
          </td>
          <td>
            <small style="color: #cbd5e1">${escapeHtml(log.outcome || 'Call Queued')}</small><br>
            <small style="color: #64748b; font-family: monospace">${log.planId || 'Planning...'} | ${log.phone}</small>
          </td>
        </tr>
      `).join('');

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  };

  // Trigger Mock Call
  mockCallForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    triggerBtn.disabled = true;
    triggerBtn.innerHTML = '<span>⏳ Dispatching CALL-E Voice Call...</span>';

    try {
      const res = await fetch('/api/mock/trigger-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerNameInput.value,
          companyName: companyNameInput.value,
          phone: document.getElementById('phoneInput').value,
          scenario: scenarioSelect.value,
          mrr: mrrInput.value
        })
      });

      const data = await res.json();
      if (data.success) {
        fetchData();
      } else {
        alert(`Failed: ${data.error}`);
      }
    } catch (err) {
      alert(`Error triggering call: ${err.message}`);
    } finally {
      triggerBtn.disabled = false;
      triggerBtn.innerHTML = '<span>🚀 Dispatch CALL-E Voice Call</span>';
    }
  });

  // Helper function to escape HTML safely
  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Initial Fetch & Auto Poll every 3s
  fetchData();
  setInterval(fetchData, 3000);
});
