// FS撿貨資料庫系統

// 全域變數
let excelData = []; // 需求表資料
let inventoryData = []; // 產品庫存表資料
let dwgPriceData = []; // DWG價格檔案資料
let allResults = [];
let unPickedResults = []; // 未撿貨產品

// 當天匯出資料追踪
let dailyExportData = {
    date: '',
    pickedItems: [],
    unPickedItems: []
};

// DOM 元素
let fileInput, inventoryFileInput, dwgFileInput, startDateInput, endDateInput, searchByDateBtn;
let searchResultsBody, unPickedBody;
let exportAllDataBtn, analysisBtn;
let uploadCountElement, inventoryCountElement, dwgCountElement;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('FS撿貨資料庫系統載入完成');
    
    // 獲取DOM元素
    fileInput = document.getElementById('excelFile');
    inventoryFileInput = document.getElementById('inventoryFile');
    dwgFileInput = document.getElementById('dwgFile');
    startDateInput = document.getElementById('startDate');
    endDateInput = document.getElementById('endDate');
    searchByDateBtn = document.getElementById('searchByDateBtn');
    searchResultsBody = document.getElementById('searchResultsBody');
    unPickedBody = document.getElementById('unPickedBody');
    exportAllDataBtn = document.getElementById('exportAllDataBtn');
    analysisBtn = document.getElementById('analysisBtn');
    uploadCountElement = document.getElementById('uploadCount');
    inventoryCountElement = document.getElementById('inventoryCount');
    dwgCountElement = document.getElementById('dwgCount');

    // 綁定事件
    fileInput.addEventListener('change', handleFileUpload);
    inventoryFileInput.addEventListener('change', handleInventoryFileUpload);
    dwgFileInput.addEventListener('change', handleDwgFileUpload);
    searchByDateBtn.addEventListener('click', handleDateSearch);
    exportAllDataBtn.addEventListener('click', exportAllPickingData);
    analysisBtn.addEventListener('click', openAnalysisPage);

    // 設定預設日期為今天
    const today = new Date().toISOString().split('T')[0];
    startDateInput.value = today;
    endDateInput.value = today;
});

// 處理檔案上傳
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) {
        updateUploadStatus(null);
        return;
    }

    console.log('開始載入檔案:', file.name);
    updateUploadStatus(file, '載入中...');
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // 取得第一個工作表
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            
            // 轉換為JSON格式
            excelData = XLSX.utils.sheet_to_json(worksheet, { 
                header: 1,
                defval: '' // 空白儲存格設為空字串
            });
            
            console.log('Excel檔案載入成功');
            console.log('總行數:', excelData.length);
            console.log('總欄位數:', excelData[0] ? excelData[0].length : 0);
            
            updateUploadStatus(file, `成功載入 ${excelData.length} 筆資料`);
            alert(`檔案載入成功！共載入 ${excelData.length} 行資料`);
            
        } catch (error) {
            console.error('檔案讀取錯誤:', error);
            updateUploadStatus(file, '載入失敗');
            alert('檔案讀取失敗，請確認檔案格式正確');
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// 更新上傳狀態顯示
function updateUploadStatus(file, statusText = null) {
    if (!file) {
        uploadCountElement.textContent = '未選擇任何檔案';
        uploadCountElement.style.color = '#666';
        return;
    }
    
    if (statusText) {
        uploadCountElement.innerHTML = `
            <strong>檔案:</strong> ${file.name}<br>
            <strong>狀態:</strong> ${statusText}
        `;
        
        if (statusText.includes('成功')) {
            uploadCountElement.style.color = '#28a745';
        } else if (statusText.includes('失敗')) {
            uploadCountElement.style.color = '#dc3545';
        } else {
            uploadCountElement.style.color = '#007bff';
        }
    } else {
        uploadCountElement.innerHTML = `
            <strong>檔案:</strong> ${file.name}<br>
            <strong>大小:</strong> ${(file.size / 1024).toFixed(2)} KB
        `;
        uploadCountElement.style.color = '#007bff';
    }
}

// 處理庫存表檔案上傳
function handleInventoryFileUpload(event) {
    const file = event.target.files[0];
    if (!file) {
        updateInventoryStatus(null);
        return;
    }

    console.log('開始載入庫存表檔案:', file.name);
    updateInventoryStatus(file, '載入中...');
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // 取得第一個工作表
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            
            // 轉換為JSON格式
            inventoryData = XLSX.utils.sheet_to_json(worksheet, { 
                header: 1,
                defval: '' // 空白儲存格設為空字串
            });
            
            console.log('庫存表檔案載入成功');
            console.log('庫存表總行數:', inventoryData.length);
            console.log('庫存表總欄位數:', inventoryData[0] ? inventoryData[0].length : 0);
            
            updateInventoryStatus(file, `成功載入 ${inventoryData.length} 筆庫存資料`);
            alert(`庫存表載入成功！共載入 ${inventoryData.length} 行資料`);
            
        } catch (error) {
            console.error('庫存表檔案讀取錯誤:', error);
            updateInventoryStatus(file, '載入失敗');
            alert('庫存表檔案讀取失敗，請確認檔案格式正確');
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// 處理DWG價格檔案上傳
function handleDwgFileUpload(event) {
    const file = event.target.files[0];
    if (!file) {
        updateDwgStatus(null);
        return;
    }

    console.log('開始載入DWG價格檔案:', file.name);
    updateDwgStatus(file, '載入中...');
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // 取得第一個工作表
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            
            // 轉換為JSON格式
            const rawData = XLSX.utils.sheet_to_json(worksheet, { 
                header: 1,
                defval: '',
                raw: false
            });
            
            // 處理DWG資料格式（按照您的Excel格式）
            dwgPriceData = processDwgData(rawData);
            
            console.log('DWG價格檔案載入成功');
            console.log('DWG價格資料筆數:', dwgPriceData.length);
            
            updateDwgStatus(file, `成功載入 ${dwgPriceData.length} 筆價格資料`);
            alert(`DWG價格檔案載入成功！共載入 ${dwgPriceData.length} 筆價格資料`);
            
        } catch (error) {
            console.error('DWG價格檔案讀取錯誤:', error);
            updateDwgStatus(file, '載入失敗');
            alert('DWG價格檔案讀取失敗，請確認檔案格式正確');
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// 更新庫存表上傳狀態顯示
function updateInventoryStatus(file, statusText = null) {
    if (!file) {
        inventoryCountElement.textContent = '未選擇任何檔案';
        inventoryCountElement.style.color = '#666';
        return;
    }
    
    if (statusText) {
        inventoryCountElement.innerHTML = `
            <strong>檔案:</strong> ${file.name}<br>
            <strong>狀態:</strong> ${statusText}
        `;
        
        if (statusText.includes('成功')) {
            inventoryCountElement.style.color = '#28a745';
        } else if (statusText.includes('失敗')) {
            inventoryCountElement.style.color = '#dc3545';
        } else {
            inventoryCountElement.style.color = '#007bff';
        }
    } else {
        inventoryCountElement.innerHTML = `
            <strong>檔案:</strong> ${file.name}<br>
            <strong>大小:</strong> ${(file.size / 1024).toFixed(2)} KB
        `;
        inventoryCountElement.style.color = '#007bff';
    }
}

// 更新DWG價格檔案上傳狀態顯示
function updateDwgStatus(file, statusText = null) {
    if (!file) {
        dwgCountElement.textContent = '未選擇任何檔案';
        dwgCountElement.style.color = '#666';
        return;
    }
    
    if (statusText) {
        dwgCountElement.innerHTML = `
            <strong>檔案:</strong> ${file.name}<br>
            <strong>狀態:</strong> ${statusText}
        `;
        
        if (statusText.includes('成功')) {
            dwgCountElement.style.color = '#28a745';
        } else if (statusText.includes('失敗')) {
            dwgCountElement.style.color = '#dc3545';
        } else {
            dwgCountElement.style.color = '#007bff';
        }
    } else {
        dwgCountElement.innerHTML = `
            <strong>檔案:</strong> ${file.name}<br>
            <strong>大小:</strong> ${(file.size / 1024).toFixed(2)} KB
        `;
        dwgCountElement.style.color = '#007bff';
    }
}

// 處理DWG資料格式
function processDwgData(rawData) {
    if (rawData.length === 0) return [];
    
    const headers = rawData[0];
    const rows = rawData.slice(1);
    
    console.log('DWG檔案標題:', headers);
    
    return rows.map(row => {
        const item = {};
        
        // 按照您的Excel格式映射
        item.micStartDate = row[0] || '';    // A欄：訂購日期
        item.partNumber = row[1] || '';      // B欄：料號
        item.version = row[2] || '';         // C欄：版本
        item.description = row[3] || '';     // D欄：中文識別
        item.quantity = row[4] || '';        // E欄：訂單總量
        item.unitPrice = row[5] || '';       // F欄：單價
        item.totalAmount = row[6] || '';     // G欄：總金額
        item.poNumber = row[7] || '';        // H欄：PO單號
        
        // 清理單價格式
        if (item.unitPrice) {
            item.unitPrice = String(item.unitPrice).replace(/[$￥€£¥,\s]/g, '').trim();
        }
        
        return item;
    }).filter(item => 
        // 過濾有效資料（至少要有料號和單價）
        item.partNumber && item.partNumber.toString().trim() !== '' &&
        item.unitPrice && item.unitPrice.toString().trim() !== ''
    );
}

// 獲取庫存數量
function getInventoryQuantity(partNumber, version) {
    if (!inventoryData || inventoryData.length === 0) {
        return '無庫存資料';
    }
    
    // 獲取庫存表標題行
    const headers = inventoryData[0];
    
    // 尋找相關欄位索引
    let partNumberIndex = -1;
    let versionIndex = -1;
    let quantityIndex = -1;
    
    headers.forEach((header, index) => {
        const headerStr = String(header).toLowerCase().trim();
        
        // 料號欄位匹配
        if (headerStr.includes('料號') || headerStr.includes('part') || 
            headerStr.includes('item') || headerStr.includes('product')) {
            partNumberIndex = index;
        }
        // 版本欄位匹配
        else if (headerStr.includes('版本') || headerStr.includes('version') || 
                 headerStr.includes('rev') || headerStr.includes('型號')) {
            versionIndex = index;
        }
        // 庫存數量欄位匹配
        else if (headerStr.includes('庫存') || headerStr.includes('inventory') || 
                 headerStr.includes('stock') || headerStr.includes('現有量') ||
                 headerStr.includes('可用量')) {
            quantityIndex = index;
        }
    });
    
    if (partNumberIndex === -1 || quantityIndex === -1) {
        return '無法匹配';
    }
    
    // 搜尋匹配的庫存記錄
    for (let i = 1; i < inventoryData.length; i++) {
        const row = inventoryData[i];
        if (!row || row.length === 0) continue;
        
        const inventoryPartNumber = String(row[partNumberIndex] || '').trim();
        const inventoryVersion = versionIndex >= 0 ? String(row[versionIndex] || '').trim() : '';
        
        // 料號匹配
        if (inventoryPartNumber === String(partNumber).trim()) {
            // 如果有版本資料，也需要匹配版本
            if (version && versionIndex >= 0) {
                if (inventoryVersion === String(version).trim()) {
                    return row[quantityIndex] || '0';
                }
            } else {
                // 沒有版本資料或庫存表沒有版本欄位，只匹配料號
                return row[quantityIndex] || '0';
            }
        }
    }
    
    return '0';
}

// 處理日期搜尋
function handleDateSearch() {
    if (!excelData || excelData.length === 0) {
        alert('請先上傳Excel檔案');
        return;
    }

    const startDate = startDateInput.value;
    const endDate = endDateInput.value;

    if (!startDate || !endDate) {
        alert('請選擇開始和結束日期');
        return;
    }

    console.log('開始搜尋日期範圍:', { startDate, endDate });
    
    const { matchedResults, unMatchedResults } = searchExcelData(startDate, endDate);
    displaySearchResults(matchedResults);
    displayUnPickedResults(unMatchedResults);
}

// 搜尋Excel資料
function searchExcelData(startDate, endDate) {
    const matchedResults = [];
    const unMatchedResults = [];
    
    // 找出欄位索引（根據客戶Excel的固定格式）
    const headers = excelData[0];
    let partNumberIndex = 2;  // C欄位 (料號)
    let versionIndex = 3;     // D欄位 (版本)
    let quantityIndex = -1;   // 數量欄位待確認
    let poNumberIndex = 12;   // M欄位 (PO單號)
    let micStartDateIndex = 38; // AM欄位 (MIC需求起日)
    let micEndDateIndex = -1; // MIC需求訖日欄位待確認
    
    // 尋找數量和MIC需求訖日欄位
    headers.forEach((header, index) => {
        const headerStr = String(header).toLowerCase().trim();
        
        // 數量欄位匹配
        if (headerStr.includes('數量') || headerStr.includes('qty') || 
            headerStr.includes('quantity') || headerStr.includes('需求數量') ||
            headerStr.includes('訂購數量')) {
            quantityIndex = index;
        } 
        // MIC需求訖日欄位匹配
        else if ((headerStr.includes('mic') || headerStr.includes('需求')) && 
                 (headerStr.includes('訖') || headerStr.includes('end') || 
                  headerStr.includes('結束') || headerStr.includes('to'))) {
            micEndDateIndex = index;
        }
    });
    
    console.log('Excel標題列 (前50個欄位):', headers.slice(0, 50));
    console.log('Excel標題列總數:', headers.length);
    
    // 顯示關鍵欄位的標題
    console.log('關鍵欄位資訊:', {
        'C欄位(料號)': `索引${partNumberIndex}: ${headers[partNumberIndex]}`,
        'D欄位(版本)': `索引${versionIndex}: ${headers[versionIndex]}`,
        'M欄位(PO單號)': `索引${poNumberIndex}: ${headers[poNumberIndex]}`,
        'AM欄位(MIC需求起日)': `索引${micStartDateIndex}: ${headers[micStartDateIndex]}`,
        '數量欄位': `索引${quantityIndex}: ${headers[quantityIndex]}`,
        'MIC需求訖日': `索引${micEndDateIndex}: ${headers[micEndDateIndex]}`
    });

    if (micStartDateIndex === -1) {
        alert('找不到日期相關欄位，請確認Excel檔案包含日期資訊');
        return { matchedResults, unMatchedResults };
    }

    // 搜尋資料
    let totalRows = 0;
    let matchedRows = 0;
    let unMatchedRows = 0;
    let dateMatchCount = 0; // 統計有多少筆資料有日期
    
    console.log('開始搜尋資料...');
    console.log('Excel總行數:', excelData.length);
    console.log('搜尋日期範圍:', { startDate, endDate });
    
    for (let i = 1; i < excelData.length; i++) {
        const row = excelData[i];
        if (!row || row.length === 0) continue;
        
        totalRows++;
        
        let micStartDate = '';
        if (micStartDateIndex >= 0 && row[micStartDateIndex]) {
            micStartDate = convertExcelDate(row[micStartDateIndex]);
            if (micStartDate) dateMatchCount++;
        }
        
        // 建立基本項目資料
        const item = {
            partNumber: row[partNumberIndex] || '',
            version: row[versionIndex] || '',
            quantity: row[quantityIndex] || '',
            poNumber: row[poNumberIndex] || '',
            micStartDate: micStartDate,
            micEndDate: micEndDateIndex >= 0 ? convertExcelDate(row[micEndDateIndex]) : '',
            unitPrice: '', // 初始化單價欄位，稍後會由DWG價格配對填入
            rowIndex: i
        };
        
        // 檢查是否有基本資料（料號或PO單號）
        if (!item.partNumber && !item.poNumber) {
            continue; // 跳過空資料行
        }
        
        // 除錯：顯示前10筆有日期的資料
        if (micStartDate && dateMatchCount <= 10) {
            console.log(`第${i}行有日期資料:`, {
                行號: i,
                料號: row[2],
                PO單號: row[12],
                AM欄位原始值: row[38],
                轉換後日期: micStartDate,
                搜尋範圍: `${startDate} 到 ${endDate}`,
                是否符合: isDateInRange(micStartDate, startDate, endDate)
            });
        }
        
        // 檢查日期是否在搜尋範圍內
        if (micStartDate && isDateInRange(micStartDate, startDate, endDate)) {
            matchedRows++;
            matchedResults.push(item);
            
            // 除錯：顯示匹配的資料
            console.log(`找到匹配第${matchedRows}筆 (行${i}):`, item);
        } else if (item.partNumber || item.poNumber) {
            // 有料號或PO單號但日期不符合條件的資料
            unMatchedRows++;
            unMatchedResults.push(item);
        }
    }
    
    console.log(`總共處理 ${totalRows} 行資料`);
    console.log(`符合日期條件: ${matchedRows} 筆`);
    console.log(`未符合日期條件: ${unMatchedRows} 筆`);
    
    // 合併相同料號和PO單號的資料，數量加總
    const mergedMatchedResults = mergeResultsByPartAndPO(matchedResults);
    // 未撿貨產品不合併，保留每個PO的獨立記錄以便追蹤
    const mergedUnMatchedResults = unMatchedResults;
    
    console.log(`合併後 - 符合條件: ${mergedMatchedResults.length} 筆, 未符合條件: ${mergedUnMatchedResults.length} 筆`);
    
    allResults = mergedMatchedResults;
    unPickedResults = mergedUnMatchedResults;
    
    return { 
        matchedResults: mergedMatchedResults, 
        unMatchedResults: mergedUnMatchedResults 
    };
}

// 合併相同料號和PO單號的資料，數量加總

// 合併相同料號和PO單號的資料，數量加總
function mergeResultsByPartAndPO(results) {
    const mergedMap = new Map();
    
    results.forEach(item => {
        // 建立唯一鍵：料號 + PO單號
        const key = `${item.partNumber}_${item.poNumber}`;
        
        if (mergedMap.has(key)) {
            // 如果已存在，數量加總
            const existing = mergedMap.get(key);
            const existingQty = parseFloat(existing.quantity) || 0;
            const currentQty = parseFloat(item.quantity) || 0;
            
            existing.quantity = (existingQty + currentQty).toString();
            
            // 更新日期範圍（取較早的起日和較晚的訖日）
            if (item.micStartDate && (!existing.micStartDate || item.micStartDate < existing.micStartDate)) {
                existing.micStartDate = item.micStartDate;
            }
            if (item.micEndDate && (!existing.micEndDate || item.micEndDate > existing.micEndDate)) {
                existing.micEndDate = item.micEndDate;
            }
            
            console.log(`合併資料: ${item.partNumber} + ${item.poNumber}, 數量: ${existingQty} + ${currentQty} = ${existing.quantity}`);
        } else {
            // 如果不存在，新增
            mergedMap.set(key, { ...item });
        }
    });
    
    return Array.from(mergedMap.values());
}

// 合併相同料號的資料，只保留料號和數量加總（用於未撿貨產品）
function mergeResultsByPartNumber(results) {
    const mergedMap = new Map();
    
    results.forEach(item => {
        // 使用料號+版本作為鍵來合併
        const key = `${item.partNumber}_${item.version || ''}`;
        
        // 跳過沒有料號的項目
        if (!item.partNumber || item.partNumber.trim() === '') {
            return;
        }
        
        if (mergedMap.has(key)) {
            // 如果已存在，數量加總
            const existing = mergedMap.get(key);
            const existingQty = parseFloat(existing.quantity) || 0;
            const currentQty = parseFloat(item.quantity) || 0;
            
            existing.quantity = (existingQty + currentQty).toString();
            
            // 收集所有PO單號
            if (item.poNumber && !existing.poNumbers.includes(item.poNumber)) {
                existing.poNumbers.push(item.poNumber);
            }
            
            console.log(`合併料號+版本: ${item.partNumber} ${item.version || ''}, 數量: ${existingQty} + ${currentQty} = ${existing.quantity}`);
        } else {
            // 如果不存在，新增（保留料號、版本、數量和PO單號）
            mergedMap.set(key, {
                partNumber: item.partNumber,
                version: item.version,
                quantity: item.quantity || '0',
                poNumbers: item.poNumber ? [item.poNumber] : []
            });
        }
    });
    
    return Array.from(mergedMap.values());
}

// 顯示未撿貨產品
function displayUnPickedResults(results) {
    unPickedBody.innerHTML = '';
    
    // 更新結果筆數顯示
    const unPickedCountElement = document.getElementById('unPickedCount');
    if (unPickedCountElement) {
        unPickedCountElement.textContent = `(共有 ${results.length} 筆資料)`;
    }
    
    if (results.length === 0) {
        unPickedBody.innerHTML = '<tr><td colspan="5">沒有其他未撿貨的資料</td></tr>';
        return;
    }
    
    results.forEach((item, index) => {
        const inventoryInfo = findInventoryInfo(item.partNumber || '');
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${`${item.partNumber || ''}  ${item.version ? `版本${item.version}` : ''}`.trim()}</td>
            <td>${inventoryInfo.chineseName}</td>
            <td>${item.quantity || ''}</td>
            <td>${inventoryInfo.stockQuantity}</td>
            <td>${item.poNumber || ''}</td>
        `;
        unPickedBody.appendChild(row);
    });
    
    console.log('未撿貨產品顯示完成，共', results.length, '筆資料');
}

// 轉換Excel日期格式
function convertExcelDate(excelDate) {
    if (!excelDate && excelDate !== 0) return '';
    
    console.log('日期轉換:', { 原始值: excelDate, 類型: typeof excelDate });
    
    // 如果是Excel的數字日期格式（最常見的情況）
    if (typeof excelDate === 'number') {
        // 使用更準確的Excel日期轉換
        // Excel的基準：1900年1月1日是數字1
        // 但要考慮Excel的1900年閏年錯誤
        
        // 直接使用標準公式：Excel日期 - 25569 = Unix天數（從1970-01-01開始）
        // 25569 = 從1900-01-01到1970-01-01的天數
        const unixDays = excelDate - 25569;
        const resultDate = new Date(unixDays * 24 * 60 * 60 * 1000);
        
        const result = resultDate.toISOString().split('T')[0];
        
        console.log('數字日期轉換:', { 
            Excel數字: excelDate, 
            Unix天數: unixDays,
            計算結果: result,
            resultDate: resultDate
        });
        return result;
    }
    
    // 如果已經是字串格式的日期
    if (typeof excelDate === 'string') {
        // 移除可能的時間部分，只保留日期
        let dateStr = excelDate.trim().split(' ')[0];
        
        console.log('處理字串日期:', dateStr);
        
        // 如果字串看起來像數字，嘗試當作Excel數字日期處理
        if (/^\d+(\.\d+)?$/.test(dateStr)) {
            const numDate = parseFloat(dateStr);
            console.log('字串數字轉換為數字:', numDate);
            return convertExcelDate(numDate);
        }
        
        // 嘗試解析各種日期格式
        let date;
        
        // 處理 2025/9/4 或 2025/09/09 格式
        if (dateStr.includes('/')) {
            const parts = dateStr.split('/');
            if (parts.length === 3) {
                const year = parseInt(parts[0]);
                const month = parseInt(parts[1]) - 1; // JavaScript月份從0開始
                const day = parseInt(parts[2]);
                date = new Date(year, month, day);
                console.log('斜線日期解析:', { parts, year, month: month+1, day, result: date });
            }
        }
        // 處理 2025-09-09 格式
        else if (dateStr.includes('-')) {
            date = new Date(dateStr);
            console.log('橫線日期解析:', { input: dateStr, result: date });
        }
        // 處理 20250909 數字字串格式
        else if (/^\d{8}$/.test(dateStr)) {
            const year = parseInt(dateStr.substring(0, 4));
            const month = parseInt(dateStr.substring(4, 6)) - 1;
            const day = parseInt(dateStr.substring(6, 8));
            date = new Date(year, month, day);
            console.log('8位數字解析:', { input: dateStr, year, month: month+1, day, result: date });
        }
        // 其他格式嘗試直接解析
        else {
            date = new Date(dateStr);
            console.log('直接解析:', { input: dateStr, result: date });
        }
        
        if (!isNaN(date.getTime())) {
            const result = date.toISOString().split('T')[0];
            console.log('字串日期轉換成功:', { 輸入: excelDate, 輸出: result });
            return result;
        }
        
        console.log('字串日期轉換失敗:', excelDate);
        return dateStr; // 如果轉換失敗，返回原始字串
    }
    
    console.log('無法轉換的日期格式:', excelDate);
    return '';
}

// 檢查日期是否在範圍內
function isDateInRange(targetDate, startDate, endDate) {
    const target = new Date(targetDate);
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    return target >= start && target <= end;
}

// 顯示搜尋結果
function displaySearchResults(results) {
    searchResultsBody.innerHTML = '';
    
    // 更新結果筆數顯示
    const resultCountElement = document.getElementById('resultCount');
    if (resultCountElement) {
        resultCountElement.textContent = `(共有 ${results.length} 筆資料)`;
    }
    
    if (results.length === 0) {
        searchResultsBody.innerHTML = '<tr><td colspan="8">沒有找到符合條件的資料</td></tr>';
        return;
    }
    
    results.forEach((item, index) => {
        const row = document.createElement('tr');
        
        // 計算單價和小計
        const quantity = parseFloat(item.quantity) || 0;
        const unitPrice = parseFloat(item.unitPrice) || 0;
        const subtotal = quantity * unitPrice;
        
        // PO單號加上 Rev.: 00
        const poNumberWithRev = item.poNumber ? `${item.poNumber} Rev.: 00` : '';
        
        // 按照新的欄位順序顯示
        row.innerHTML = `
            <td>${item.micStartDate || ''}</td>
            <td>${item.micEndDate || ''}</td>
            <td>${item.partNumber || ''}</td>
            <td>${item.version || ''}</td>
            <td>${quantity}</td>
            <td>${unitPrice.toLocaleString('zh-TW', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>${subtotal.toLocaleString('zh-TW', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>${poNumberWithRev}</td>
        `;
        searchResultsBody.appendChild(row);
    });
    
    console.log('搜尋結果顯示完成，共', results.length, '筆資料');
}

// 匯出所有撿貨資訊（包含撿貨產品和未撿貨產品）
function exportAllPickingData() {
    // 檢查是否有資料可以匯出
    const hasPickedData = allResults && allResults.length > 0;
    const hasUnPickedData = unPickedResults && unPickedResults.length > 0;
    
    if (!hasPickedData && !hasUnPickedData) {
        alert('沒有撿貨資料可以匯出，請先進行搜尋');
        return;
    }
    
    let message = '確定要匯出撿貨資訊嗎？\n\n';
    if (hasPickedData) {
        message += `撿貨產品：${allResults.length} 筆\n`;
    }
    if (hasUnPickedData) {
        message += `未撿貨產品：${unPickedResults.length} 筆\n`;
    }
    
    if (confirm(message)) {
        exportCombinedResults();
    }
}

// 匯出合併的撿貨資訊
function exportCombinedResults() {
    // 檢查是否為新的一天
    const currentDate = new Date();
    const year = currentDate.getFullYear().toString(); 
    const month = (currentDate.getMonth() + 1).toString().padStart(2, '0'); 
    const day = currentDate.getDate().toString().padStart(2, '0'); 
    const today = year + month + day; 
    
    // 如果是新的一天，重置資料
    if (dailyExportData.date !== today) {
        dailyExportData = {
            date: today,
            pickedItems: [],
            unPickedItems: []
        };
    }
    
    // 處理撿貨產品資料
    if (allResults && allResults.length > 0) {
        allResults.forEach(item => {
            const partNumber = `${item.partNumber || ''}  ${item.version ? `版本${item.version}` : ''}`.trim();
            const inventoryInfo = findInventoryInfo(item.partNumber || '');
            
            dailyExportData.pickedItems.push({
                partNumber: partNumber,
                quantity: item.quantity || '',
                poNumber: item.poNumber || '',
                micStartDate: item.micStartDate || '',
                micEndDate: item.micEndDate || '',
                chineseName: inventoryInfo.chineseName,
                stockQuantity: inventoryInfo.stockQuantity
            });
        });
    }
    
    // 處理未撿貨產品資料
    if (unPickedResults && unPickedResults.length > 0) {
        unPickedResults.forEach(item => {
            const inventoryInfo = findInventoryInfo(item.partNumber || '');
            
            dailyExportData.unPickedItems.push({
                partNumber: `${item.partNumber || ''}  ${item.version ? `版本${item.version}` : ''}`.trim(),
                chineseName: inventoryInfo.chineseName,
                quantity: item.quantity || '',
                stockQuantity: inventoryInfo.stockQuantity,
                poNumber: item.poNumber || ''
            });
        });
    }
    
    // 產生完整的Excel檔案
    generateDailyExcelFile();
    
    const totalItems = (allResults ? allResults.length : 0) + (unPickedResults ? unPickedResults.length : 0);
    console.log(`匯出 ${totalItems} 筆撿貨資訊到Excel檔案`);
    alert(`撿貨資訊匯出完成！\n撿貨產品：${allResults ? allResults.length : 0} 筆\n未撿貨產品：${unPickedResults ? unPickedResults.length : 0} 筆`);
}

// 從庫存表中查找產品資訊
function findInventoryInfo(partNumber) {
    if (!inventoryData || inventoryData.length === 0) {
        return { chineseName: '', stockQuantity: '' };
    }

    // 找出庫存表的欄位索引
    const headers = inventoryData[0];
    let partNumberIndex = -1;
    let chineseNameIndex = -1;
    let stockQuantityIndex = -1;

    // 尋找相關欄位
    headers.forEach((header, index) => {
        const headerStr = String(header).toLowerCase().trim();
        
        // 料號欄位匹配
        if (headerStr.includes('料號') || headerStr.includes('part') || 
            headerStr.includes('品號') || headerStr.includes('product')) {
            partNumberIndex = index;
        }
        // 中文識別欄位匹配
        else if (headerStr.includes('中文') || headerStr.includes('識別') || 
                 headerStr.includes('品名') || headerStr.includes('描述') || 
                 headerStr.includes('name') || headerStr.includes('description')) {
            chineseNameIndex = index;
        }
        // 庫存量欄位匹配
        else if (headerStr.includes('庫存') || headerStr.includes('存量') || 
                 headerStr.includes('stock') || headerStr.includes('inventory') ||
                 headerStr.includes('qty') || headerStr.includes('數量')) {
            stockQuantityIndex = index;
        }
    });

    // 搜尋匹配的料號
    for (let i = 1; i < inventoryData.length; i++) {
        const row = inventoryData[i];
        const rowPartNumber = String(row[partNumberIndex] || '').trim();
        
        if (rowPartNumber && rowPartNumber === partNumber.trim()) {
            return {
                chineseName: String(row[chineseNameIndex] || '').trim(),
                stockQuantity: String(row[stockQuantityIndex] || '').trim()
            };
        }
    }

    return { chineseName: '', stockQuantity: '' };
}

// 按PO單號組織未撿貨產品資料
function organizeUnPickedByPO(unPickedItems) {
    const poGroups = new Map();
    
    unPickedItems.forEach(item => {
        const inventoryInfo = findInventoryInfo(item.partNumber || '');
        const itemData = {
            partNumber: item.partNumber,
            chineseName: inventoryInfo.chineseName,
            quantity: item.quantity,
            stockQuantity: inventoryInfo.stockQuantity
        };
        
        if (item.poNumbers && item.poNumbers.length > 0) {
            // 如果有PO單號，按PO分組
            item.poNumbers.forEach(poNumber => {
                if (!poGroups.has(poNumber)) {
                    poGroups.set(poNumber, {
                        poNumber: poNumber,
                        items: [],
                        totalQuantity: 0
                    });
                }
                
                const group = poGroups.get(poNumber);
                group.items.push(itemData);
                group.totalQuantity += parseFloat(item.quantity) || 0;
            });
        } else {
            // 如果沒有PO單號，歸類到"無PO單號"組
            if (!poGroups.has('無PO單號')) {
                poGroups.set('無PO單號', {
                    poNumber: '無PO單號',
                    items: [],
                    totalQuantity: 0
                });
            }
            
            const group = poGroups.get('無PO單號');
            group.items.push(itemData);
            group.totalQuantity += parseFloat(item.quantity) || 0;
        }
    });
    
    return Array.from(poGroups.values());
}

// 匯出資料
function exportResults(items, type) {
    // 檢查是否為新的一天
    const currentDate = new Date();
    const year = currentDate.getFullYear().toString(); 
    const month = (currentDate.getMonth() + 1).toString().padStart(2, '0'); 
    const day = currentDate.getDate().toString().padStart(2, '0'); 
    const today = year + month + day; 
    
    // 如果是新的一天，重置資料
    if (dailyExportData.date !== today) {
        dailyExportData = {
            date: today,
            pickedItems: [],
            unPickedItems: []
        };
    }
    
    // 將新資料加入當天的累積資料
    if (type === '未撿貨產品') {
        items.forEach(item => {
            const inventoryInfo = findInventoryInfo(item.partNumber || '');
            
            dailyExportData.unPickedItems.push({
                partNumber: `${item.partNumber || ''}  ${item.version ? `版本${item.version}` : ''}`.trim(),
                chineseName: inventoryInfo.chineseName,
                quantity: item.quantity || '',
                stockQuantity: inventoryInfo.stockQuantity,
                poNumber: item.poNumber || ''
            });
        });
    } else {
        items.forEach(item => {
            const partNumber = `${item.partNumber || ''}  ${item.version ? `版本${item.version}` : ''}`.trim();
            const inventoryInfo = findInventoryInfo(item.partNumber || '');
            
            dailyExportData.pickedItems.push({
                partNumber: partNumber,
                quantity: item.quantity || '',
                poNumber: item.poNumber || '',
                micStartDate: item.micStartDate || '',
                micEndDate: item.micEndDate || '',
                chineseName: inventoryInfo.chineseName,
                stockQuantity: inventoryInfo.stockQuantity
            });
        });
    }
    
    // 產生完整的Excel檔案
    generateDailyExcelFile();
    
    console.log(`加入 ${items.length} 筆${type}到當天匯出資料`);
    alert(`已加入 ${items.length} 筆${type}到當天匯出檔案！`);
}

// 產生當天完整的Excel檔案
function generateDailyExcelFile() {
    const wb = XLSX.utils.book_new();
    
    // 如果有撿貨產品資料，建立撿貨清單工作表
    if (dailyExportData.pickedItems.length > 0) {
        const pickedData = [
            ['料號', '中文識別', '數量', '庫存量', 'PO單號', 'MIC需求起日', 'MIC需求訖日'], // 標題列
            ...dailyExportData.pickedItems.map(item => [
                item.partNumber,
                item.chineseName,
                item.quantity,
                item.stockQuantity,
                item.poNumber,
                item.micStartDate,
                item.micEndDate
            ])
        ];
        
        const pickedWs = XLSX.utils.aoa_to_sheet(pickedData);
        
        // 設定撿貨產品欄寬
        pickedWs['!cols'] = [
            { wch: 25 }, // 料號欄寬
            { wch: 20 }, // 中文識別欄寬
            { wch: 10 }, // 數量欄寬
            { wch: 10 }, // 庫存量欄寬
            { wch: 20 }, // PO單號欄寬
            { wch: 15 }, // MIC需求起日欄寬
            { wch: 15 }  // MIC需求訖日欄寬
        ];
        
        applyExcelStyles(pickedWs, pickedData.length, 7);
        XLSX.utils.book_append_sheet(wb, pickedWs, "FS撿貨清單");
    }
    
    // 如果有未撿貨產品資料，建立未撿貨總表工作表
    if (dailyExportData.unPickedItems.length > 0) {
        // 按料號和PO組織資料
        const partPoMap = new Map(); // 料號 -> {中文識別, PO數量映射, 總計}
        const allPONumbers = new Set(); // 收集所有PO單號
        
        // 第一遍：收集所有PO單號和料號資訊
        dailyExportData.unPickedItems.forEach(item => {
            const partKey = item.partNumber;
            
            if (!partPoMap.has(partKey)) {
                partPoMap.set(partKey, {
                    chineseName: item.chineseName,
                    poQuantities: new Map(),
                    total: 0
                });
            }
            
            const partData = partPoMap.get(partKey);
            const currentQty = parseFloat(item.quantity) || 0;
            
            // 累加該PO的數量
            if (partData.poQuantities.has(item.poNumber)) {
                partData.poQuantities.set(item.poNumber, 
                    partData.poQuantities.get(item.poNumber) + currentQty);
            } else {
                partData.poQuantities.set(item.poNumber, currentQty);
            }
            
            partData.total += currentQty;
            allPONumbers.add(item.poNumber);
        });
        
        // 排序PO單號
        const sortedPONumbers = Array.from(allPONumbers).sort();
        
        // 創建表格資料
        const unPickedData = [];
        
        // 表頭：料號 | 中文識別 | PO1 | PO2 | ... | 總計
        const headers = ['料號', '中文識別', ...sortedPONumbers, '總計'];
        unPickedData.push(headers);
        
        // 資料行
        partPoMap.forEach((partData, partNumber) => {
            const row = [partNumber, partData.chineseName];
            
            // 為每個PO添加數量（如果沒有則為空）
            sortedPONumbers.forEach(poNumber => {
                const qty = partData.poQuantities.get(poNumber) || '';
                row.push(qty);
            });
            
            // 添加總計
            row.push(partData.total);
            unPickedData.push(row);
        });
        
        // 計算小計行
        const subtotalRow = ['小計', ''];
        let grandTotal = 0;
        
        sortedPONumbers.forEach(poNumber => {
            let poTotal = 0;
            partPoMap.forEach(partData => {
                poTotal += partData.poQuantities.get(poNumber) || 0;
            });
            subtotalRow.push(poTotal);
            grandTotal += poTotal;
        });
        subtotalRow.push(grandTotal);
        unPickedData.push(subtotalRow);
        
        const unPickedWs = XLSX.utils.aoa_to_sheet(unPickedData);
        
        // 動態設定欄寬
        const colWidths = [
            { wch: 25 }, // 料號欄寬
            { wch: 20 }  // 中文識別欄寬
        ];
        // 為每個PO單號欄位添加寬度
        sortedPONumbers.forEach(() => {
            colWidths.push({ wch: 12 });
        });
        colWidths.push({ wch: 12 }); // 總計欄寬度
        
        unPickedWs['!cols'] = colWidths;
        
        applyExcelStyles(unPickedWs, unPickedData.length, headers.length);
        XLSX.utils.book_append_sheet(wb, unPickedWs, "未撿貨總表");
    }
    
    // 設定工作簿屬性
    wb.Props = {
        Title: "FS撊貨清單",
        Subject: "FS撿貨資料",
        Author: "FS撿貨系統",
        CreatedDate: new Date()
    };
    
    wb.Workbook = {
        Views: [{
            RTL: false
        }]
    };
    
    // 產生檔名
    const filename = `FS_撿貨清單_${dailyExportData.date}.xlsx`;
    
    // 下載檔案
    XLSX.writeFile(wb, filename, {
        bookType: 'xlsx',
        type: 'buffer',
        cellStyles: true,
        sheetStubs: false
    });
}

// 應用Excel樣式的輔助函數
function applyExcelStyles(ws, rowCount, colCount) {
    // 設定列高(所有列都設為25)
    ws['!rows'] = [];
    for (let i = 0; i < rowCount; i++) {
        ws['!rows'][i] = { hpt: 25 }; // 列高25
    }
    
    // 建立字體樣式物件
    const styleObj = {
        font: {
            name: "Cambria",
            sz: 14,
            bold: false
        },
        alignment: {
            vertical: "center",
            horizontal: "left"
        }
    };
    
    // 對每個儲存格應用字體樣式
    const cellRange = XLSX.utils.decode_range(ws['!ref']);
    for (let row = cellRange.s.r; row <= cellRange.e.r; row++) {
        for (let col = cellRange.s.c; col <= cellRange.e.c; col++) {
            const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
            if (!ws[cellAddress]) continue;
            
            // 初始化儲存格樣式
            if (!ws[cellAddress].s) {
                ws[cellAddress].s = {};
            }
            
            // 應用字體設定
            ws[cellAddress].s = {
                ...ws[cellAddress].s,
                ...styleObj
            };
        }
    }
}

// 開啟撿貨資料分析頁面
function openAnalysisPage() {
    // 檢查是否有搜尋結果
    const hasPickedData = allResults && allResults.length > 0;
    
    if (!hasPickedData) {
        alert('沒有搜尋結果可以分析，請先進行搜尋');
        return;
    }
    
    try {
        // 配對DWG價格資料到搜尋結果
        const resultsWithPrices = matchPricesWithResults(allResults);
        
        // 將配對後的搜尋結果資料存儲到localStorage
        localStorage.setItem('fs_picked_data', JSON.stringify(resultsWithPrices));
        console.log('已儲存搜尋結果資料:', resultsWithPrices.length, '筆');
        
        // 清除未撿貨產品資料（確保分析頁面不會載入）
        localStorage.removeItem('fs_unpicked_data');
        
        // 儲存庫存資料供分析頁面使用
        if (inventoryData && inventoryData.length > 0) {
            localStorage.setItem('fs_inventory_data', JSON.stringify(inventoryData));
            console.log('已儲存庫存資料:', inventoryData.length, '筆');
        }
        
        // 儲存DWG價格資料供分析頁面使用
        if (dwgPriceData && dwgPriceData.length > 0) {
            localStorage.setItem('fs_dwg_data', JSON.stringify(dwgPriceData));
            console.log('已儲存DWG價格資料:', dwgPriceData.length, '筆');
        }
        
        // 開啟新頁面
        window.open('picking-analysis.html', '_blank');
        
    } catch (error) {
        console.error('儲存資料時發生錯誤:', error);
        alert('開啟分析頁面時發生錯誤，請重試');
    }
}

// 配對DWG價格資料到搜尋結果
function matchPricesWithResults(results) {
    if (!dwgPriceData || dwgPriceData.length === 0) {
        console.log('沒有DWG價格資料，返回原始搜尋結果');
        return results;
    }
    
    let matchCount = 0;
    
    console.log('開始價格配對，DWG資料筆數:', dwgPriceData.length);
    console.log('搜尋結果筆數:', results.length);
    
    // 顯示DWG資料樣本進行除錯
    console.log('DWG資料前3筆:', dwgPriceData.slice(0, 3));
    
    const resultsWithPrices = results.map(result => {
        // 尋找匹配的DWG價格資料
        const matchedPrice = dwgPriceData.find(dwgItem => {
            // 1. 料號匹配 - 只比較料號，忽略版本
            const resultPartNumber = String(result.partNumber || '').trim().toLowerCase();
            const dwgPartNumber = String(dwgItem.partNumber || '').trim().toLowerCase();
            const partNumberMatch = resultPartNumber === dwgPartNumber;
            
            // 2. PO單號匹配 - 只比較TPOM後面的10位數字
            const resultPO = String(result.poNumber || '').trim();
            const dwgPO = String(dwgItem.poNumber || '').trim();
            
            // 提取TPOM後面的10位數字
            const extractTPOMNumber = (poString) => {
                const match = poString.match(/TPOM(\d{10})/i);
                return match ? match[1] : '';
            };
            
            const resultTPOMNumber = extractTPOMNumber(resultPO);
            const dwgTPOMNumber = extractTPOMNumber(dwgPO);
            const poNumberMatch = resultTPOMNumber && dwgTPOMNumber && 
                                 resultTPOMNumber === dwgTPOMNumber;
            
            // 除錯資訊
            if (partNumberMatch) {
                console.log('料號匹配檢查:', {
                    結果料號: resultPartNumber,
                    DWG料號: dwgPartNumber,
                    料號匹配: partNumberMatch,
                    結果PO: resultPO,
                    DWG_PO: dwgPO,
                    結果TPOM號碼: resultTPOMNumber,
                    DWG_TPOM號碼: dwgTPOMNumber,
                    PO匹配: poNumberMatch,
                    最終匹配: partNumberMatch && poNumberMatch
                });
            }
            
            // 必要條件：料號匹配 AND PO單號匹配
            return partNumberMatch && poNumberMatch;
        });
        
        if (matchedPrice) {
            result.unitPrice = matchedPrice.unitPrice;
            matchCount++;
            console.log(`✅ 配對成功 - 料號: ${result.partNumber}, PO: ${result.poNumber}, 單價: ${matchedPrice.unitPrice}`);
        } else {
            // 設定預設值為0
            result.unitPrice = '0';
            console.log(`❌ 配對失敗 - 料號: ${result.partNumber}, PO: ${result.poNumber}`);
        }
        
        return result;
    });
    
    console.log(`DWG價格配對完成，共配對成功 ${matchCount} 筆，總共 ${results.length} 筆`);
    
    if (matchCount > 0) {
        alert(`DWG價格配對成功！共配對了 ${matchCount} 筆產品的單價`);
    } else {
        alert('沒有找到匹配的價格資料，請檢查DWG檔案格式和內容');
    }
    
    return resultsWithPrices;
}