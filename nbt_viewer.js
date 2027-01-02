// Import packages
import * as NBT from "https://cdn.jsdelivr.net/npm/nbtify@2.1.0/+esm";

let numbered_nbtTree = {};
let nbtData =  {};
// Add Top Bar
const fileBar = document.getElementById('file_bar');
const fileName = document.getElementById('file-name');
const downloadButton = document.getElementById('download');

async function downloadFile(nbt, filename) {
    const uint8Array = await NBT.write(nbt);
    const blob = new Blob([uint8Array], { type: 'application/octet-stream' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
downloadButton.addEventListener('click', (event) => {
    event.preventDefault();
    if (!downloadButton.classList.contains('not_ready')) {
        downloadFile(nbtData, fileName.value);
    }
});
// Inventory
const inventory = document.getElementById('inventory');
const armorAndOffhand = document.getElementById('armor-and-offhand');
const mainInventory = document.getElementById('main-inventory');
const hotbar = document.getElementById('hotbar');
const potionColors = {
    "minecraft:speed": "#33EBFF",
    "minecraft:slowness": "#8BAFE0",
    "minecraft:haste": "#D9C043",
    "minecraft:mining_fatigue": "#4A4217",
    "minecraft:strength": "#FFC700",
    "minecraft:instant_health": "#F82423",
    "minecraft:instant_damage": "#A9656A",
    "minecraft:jump_boost": "#FDFF84",
    "minecraft:nausea": "#551D4A",
    "minecraft:regeneration": "#CD5CAB",
    "minecraft:resistance": "#9146F0",
    "minecraft:fire_resistance": "#FF9900",
    "minecraft:water_breathing": "#98DAC0",
    "minecraft:invisibility": "#F6F6F6",
    "minecraft:blindness": "#1F1F23",
    "minecraft:night_vision": "#C2FF66",
    "minecraft:hunger": "#587653",
    "minecraft:weakness": "#484D48",
    "minecraft:poison": "#87A363",
    "minecraft:wither": "#736156",
    "minecraft:health_boost": "#F87D23",
    "minecraft:absorption": "#2552A5",
    "minecraft:saturation": "#F82423",
    "minecraft:glowing": "#94A061",
    "minecraft:levitation": "#CEFFFF",
    "minecraft:fatal_poison": "#4E9331",
    "minecraft:luck": "#59C106",
    "minecraft:unluck": "#C0A44D",
    "minecraft:slow_falling": "#F3CFB9",
    "minecraft:conduit_power": "#1DC2D1",
    "minecraft:dolphins_grace": "#88A3BE",
    "minecraft:bad_omen": "#0B6138",
    "minecraft:hero_of_the_village": "#44FF44",
    "minecraft:darkness": "#292721",
    "minecraft:trial_omen": "#16A6A6",
    "minecraft:raid_omen": "#DE4058",
    "minecraft:wind_charged": "#BDC9FF",
    "minecraft:weaving": "#78695A",
    "minecraft:oozing": "#99FFA3",
    "minecraft:infested": "#8C9B8C",
    "minecraft:breath_of_the_nautilus": "#00FFEE",
    "minecraft:freezing": "#9EEEEE"
}

async function populateInventory(nbtData) {
    armorAndOffhand.replaceChildren();
    mainInventory.replaceChildren();
    hotbar.replaceChildren();

    // Populate Armor and Offhand
    populateItem("equipment/head", armorAndOffhand, nbtData);
    populateItem("equipment/chest", armorAndOffhand, nbtData);
    populateItem("equipment/legs", armorAndOffhand, nbtData);
    await populateItem("equipment/feet", armorAndOffhand, nbtData);
    armorAndOffhand.append(document.createElement("p"));
    populateItem("equipment/offhand", armorAndOffhand, nbtData);

    for (let i=9; i<36; i++) {
        await populateItem("Inventory/" + i, mainInventory, nbtData);
    }

    for (let i=0; i<9; i++) {
        await populateItem("Inventory/" + i, hotbar, nbtData);
    }

    console.log("Populated Inventory");
}
async function populateItem(path, destination, nbtData) {
    const itemDiv = document.createElement("div");
    itemDiv.id = path;
    itemDiv.classList.add("inventory_item");
    const itemId = await getValueAtPath(nbtData, path + "/id");
    const itemCount = await getValueAtPath(nbtData, path + "/count");
    const countText = document.createElement("h5");
    const itemImg = document.createElement("img");
    // Check for potion or tipped_arrow and color them
    if (itemId == "minecraft:tipped_arrow") {
        const arrowTipDiv = document.createElement("div");
        arrowTipDiv.classList.add("tipped_arrow");
        const potionContents = getValueAtPath(nbtData, path + "/components/minecraft:potion_contents");
        if (Object.keys(potionContents).length === 1) {
            // Object.values turns potionContents to values [0] gets the first val, .replace functions remove long_ short_ because it isn't in potionColors[]
            const potionColor = potionColors[Object.values(potionContents)[0].replace("long_", "").replace("short_", "")];
            arrowTipDiv.style = "--potion-color: " + potionColor;
        } else {
            arrowTipDiv.style = "--potion-color: #385DC6"
        }
        itemDiv.append(arrowTipDiv);
    } else {
        if (getValueAtPath(nbtData, path + "/id") == undefined) {
            destination.append(itemDiv);
            return;
        }
        const imageURL = await getItemImage(itemId);
        itemImg.src = imageURL;
        itemDiv.append(itemImg);
    }
    // Give items enchantment glint
    try {
        if (isPlainObjectOrArray(getValueAtPath(nbtData, path + "/components/minecraft:enchantments"))) {
            itemImg.classList.add("enchanted");
        }
    } catch {}
    // Give items item count numbers
    if (itemCount > 1) {
        countText.textContent = itemCount;
        itemDiv.append(countText);
    }
    destination.append(itemDiv);
}
async function getItemImage(item_id) {
    if (item_id === "minecraft:tipped_arrow") {
        return URL.createObjectURL(await (await fetch("/img/tipped_arrow_base.png")).blob());
    }
    try {
        const response = await fetch("https://blocksitems.com/api/2026.1.3/items/" + item_id + "/icon.png?size=256");
        if (!response.ok || await response.clone().text() == "not found"){
            return URL.createObjectURL(await (await fetch("/img/missing_texture_block.png")).blob());
        }
        const imageBlob = await response.blob();
        const imageObjectURL = URL.createObjectURL(imageBlob);
        return imageObjectURL;
    } catch (error) {
        console.error("Error fetching image: " + error);
        return "/img/missing_texture_block.png";
    }
}
// Value Editor
const valueDialogue = document.getElementById('value_dialogue');
const dimmedBackground = document.getElementById('dimmed_background');
const xButton = document.getElementById('close-dialogue-box');
const saveButton = document.getElementById('save-button');
const newValue = document.getElementById('new-value');
const valueType = document.getElementById('value-type');
const itemPathDisplay = document.getElementById('item-path');
const oldValue = document.getElementById('old-value');
let editedValue = null;

xButton.addEventListener('click', () => {
    closeValueEditorWithoutSaving();
});
saveButton.addEventListener('click', () => {
    writeValueTo_nbtData(newValue.value, itemPathDisplay.textContent, valueType.value);
    valueDialogue.classList.add("hidden");
    dimmedBackground.classList.add("hidden");
    valueDialogue.hidePopover();
    editedValue.value = newValue.value;
    editedValue.placeholder = newValue.value;
});
dimmedBackground.addEventListener('click', () => {
    closeValueEditorWithoutSaving();
});
async function closeValueEditorWithoutSaving() {
    valueDialogue.classList.add("hidden");
    dimmedBackground.classList.add("hidden");
    valueDialogue.hidePopover();
}
// Get file from user
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const nbtTree = document.getElementById('nbt_tree');
const demoButton = document.getElementById('demo');

demoButton.addEventListener('click', async() => {
    demoButton.classList.add('hidden');
    const response = await fetch('demo.dat');
    const blob = await response.blob();
    const file = new File([blob], 'demo.dat', { type: 'application/octet-stream'});
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    const dropEvent = new DragEvent('drop', {
        dataTransfer: dataTransfer,
        bubbles: true,
        cancelable: true
    });
    dropZone.dispatchEvent(dropEvent);
});
dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
        dropZone.classList.add('dropped');
        nbtTree.classList.remove('hidden');
        nbtTree.classList.add('shown');
    }
});
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    console.log(e)
    const file = e.dataTransfer.files[0];
    if (file) {
        handleFile(file);
        dropZone.classList.add('dropped');
        nbtTree.classList.remove('hidden');
        nbtTree.classList.add('shown');
    }
});
// Handle and parse file
function handleFile(file) {
    demoButton.classList.add('hidden');
    dropZone.classList.remove('drag-over');
    
    console.log("File Uploaded: ", file);
    parseFile(file);
}
function readFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = () => {
            resolve(reader.result);
            console.log('File reader loaded');
        }

        reader.onerror = (e) => {
            reject(reader.error);
        }

        reader.readAsArrayBuffer(file);
    });
}
async function parseFile(file) {
    // Show main elements
    fileBar.classList.remove('hidden');
    inventory.classList.remove('hidden');
    // Read file and parse NBT data
    let arrayBuffer;
    try {
        arrayBuffer = await readFile(file);
        console.log("File loaded");
    } catch (error) {
        console.error("Error reading file:", error);
    }
    fileName.value = file.name;
    fileName.placeholder = file.name;
    nbtData = await NBT.read(arrayBuffer);
    
    nbtData.data = Object.fromEntries(
        Object.entries(nbtData.data).sort(([a], [b]) => a.localeCompare(b))
    );

    populateInventory(nbtData.data);

    console.log(nbtData.data)
    numbered_nbtTree = enumerate_nbtData(nbtData.data);
    console.log(numbered_nbtTree);
    await document.fonts.ready;
    await displayTree(nbtData.data);
    console.log("Populated tree");
    downloadButton.classList.remove('not_ready');
}
function isPlainObjectOrArray(val) {
    if (typeof val !== 'object' || val === null) {
        return false;
    }
    const proto = Object.getPrototypeOf(val)
    return proto === null || proto === Object.prototype || Array.isArray(val) || (ArrayBuffer.isView(val) && !(val instanceof DataView));
}
function createAddButton(){
    // TODO
}
function enumerate_nbtData(dict, path = "", result = {}){
    for (const key in dict) {
        const newPath = path ? `${path}/${key}` : key;
        result[Object.keys(result).length] = newPath;
        if (dict[key] !== null && typeof dict[key] === "object") {
            enumerate_nbtData(dict[key], newPath, result);
        }
    }
    return result;
}
function getValueAtPath(dict, path) {
    return path.split('/').reduce((obj, key) => obj[key], dict);
}
function getKeyOfPath(dict, path) {
    return Object.keys(dict).find(key => dict[key] === path);
}
function writeValueTo_nbtData(value, path, type) {
    const keys = path.split("/");
    const key = keys.pop();
    const parent = keys.reduce((obj, part) => obj[part], nbtData.data);
    switch (type) {
        case "byte":
            value = new NBT.Int8(Number(value));
            break;
        case "short":
            value = new NBT.Int16(Number(value));
            break;
        case "string":
            value = String(value);
            break;
        case "int":
        case "double":
            value = Number(value);
            break;
        case "float":
            value = new NBT.Float32(Number(value));
            break;
        case "long":
            value = BigInt(value);
            break;
        case "bytearray":
            value = new Int8Array(JSON.parse(value));
            break;
        case "int32array":
            value = new Int32Array(JSON.parse(value));
            break;
        case "bigint64array":
            value = new BigInt64Array(JSON.parse(value).map(BigInt));
            break;
        default:
            console.error("Unsupported type:", type);
            return;
    }
    parent[key] = value;
}
function getNBTDataType(value) {
    if (value instanceof NBT.Int8) return "Byte";
    if (value instanceof NBT.Int16) return "Short";
    if (value instanceof NBT.Float32) return "Float";
    if (typeof value === "number") {
        return Number.isInteger(value) ? "Int" : "Double";
    }
    if (typeof value === "bigint") return "Long";
    if (typeof value === "string") return "String";
    if (value instanceof Int8Array) return "ByteArray";
    if (value instanceof Int32Array) return "Int32Array";
    if (value instanceof BigInt64Array) return "BigInt64Array";
    if (Array.isArray(value)) return "List";
    if (typeof value === "object" && value !== null) return "Compound";
    
    return "Unknown";
}
async function displayTree(/**@type {Object.<number, Object>}*/nbtData) {
    for(let i=0; i < Object.keys(numbered_nbtTree).length; i++){
        let itemPath = numbered_nbtTree[i];
        const isObject = isPlainObjectOrArray(getValueAtPath(nbtData, itemPath));
        // Initialize tree item elements
        const treeItem = document.createElement('div');
        const treeItemName = document.createElement('h4');
        const treeItemValue = document.createElement('input');
        const parentItemValueDiv = document.querySelector(`#tree_item-${getKeyOfPath(numbered_nbtTree, itemPath.split('/').slice(0,-1).join("/"))} > .tree_item_value_div`)

        // Debug Stuff
        // console.log(treeItem);
        // console.log(parentItemValueDiv)
        // console.log(itemPath);
        // console.log("------------------------------------")
        
        // Assign classes and ids to tree item elements
        treeItem.classList.add('tree_item');
        treeItemName.classList.add('tree_item_name');
        treeItem.id = "tree_item-" + i;
        treeItemName.id = "tree_item_name-" + i;
        treeItemName.textContent = itemPath.split('/').at(-1);
        
        // Insert elements into HTML
        if (itemPath.split('/').length < 2) {
            // Append tree item to root NBT Tree only if the path is one long
            nbtTree.append(treeItem);
            treeItem.append(treeItemName);
        } else {
            // Append tree item to parent if longer than 1
            treeItem.classList.add("sub_tree_item");
            parentItemValueDiv.append(treeItem);
            treeItem.append(treeItemName);
        }
        
        if (!isObject) {
            treeItemValue.type = "text";
            treeItemValue.classList.add('tree_item_value');
            treeItemValue.id = "tree_item_value-" + i;
            treeItemValue.value = getValueAtPath(nbtData, itemPath);
            treeItemValue.placeholder = treeItemValue.value;
            treeItem.append(treeItemValue);

            // Write new value when enter is pressed or is clicked off
            treeItemValue.addEventListener('keydown', function (event) {
                if (event.key === "Enter") {
                    saveNewValue(event, itemPath, nbtData, treeItemValue);
                }
            });
            treeItemValue.addEventListener('blur', function (event) {
                if (treeItemValue.value != getValueAtPath(nbtData, itemPath)){
                    saveNewValue(event, itemPath, nbtData, treeItemValue);
                }
            });
        }
        // Wait until text is loaded and check for overflow and check and format objects
        await overflowAndObjectItemDisplay(treeItem, treeItemName, isObject, treeItemValue, parentItemValueDiv);
    }
}
async function saveNewValue(event, itemPath, nbtData, treeItemValue) {
    event.preventDefault();
    if (!valueDialogue.matches(":popover-open")) {
        valueDialogue.classList.remove("hidden");
        dimmedBackground.classList.remove("hidden");
        valueDialogue.showPopover();
        oldValue.textContent = getValueAtPath(nbtData, itemPath);
        itemPathDisplay.textContent = itemPath;
        newValue.value = treeItemValue.value;
        valueType.value = getNBTDataType(getValueAtPath(nbtData, itemPath)).toLowerCase();
        editedValue = treeItemValue;
    }
}
async function overflowAndObjectItemDisplay(treeItem, treeItemName, isObject, treeItemValue, parentItemValueDiv){
    if (isObject || (treeItemValue.scrollWidth > treeItemValue.clientWidth)){
        // Initialize elements
        const expandButton = document.createElement('button');
        const nameAndButtonsRow = document.createElement('div');
        const treeItemValueDiv = document.createElement('div');

        // Assign classes and ids and format
        expandButton.classList.add('expand_button');
        expandButton.textContent = "...";
        expandButton.style.fontWeight = "bold";

        nameAndButtonsRow.classList.add('name_and_buttons_row');

        treeItemValueDiv.classList.add('tree_item_value_div');

        treeItem.classList.add('overflow')
        
        // Insert elements into HTML
        treeItemName.remove();
        nameAndButtonsRow.append(treeItemName);
        treeItem.append(nameAndButtonsRow);
        nameAndButtonsRow.append(expandButton);
        
        if (!isObject) {
            // Logic for when the item only contains a value
            treeItem.append(treeItemValueDiv);
            treeItemValue.classList.add('overflown');
            treeItemValue.remove();
            treeItemValueDiv.append(treeItemValue);
        } else if (treeItem.classList.contains("sub_tree_item")) {
            // Logic for when the item isn't at the root and isn't a value
            treeItem.remove();
            parentItemValueDiv.append(treeItem);
            treeItem.append(treeItemValueDiv);
        } else {
            // Logic for when the item is at the root
            treeItem.append(treeItemValueDiv);
        }

        // Make expand button work
        expandButton.addEventListener('click', () => {
            if (treeItemValueDiv.classList.contains('expanded')){
                expandButton.textContent = "...";
            } else {
                expandButton.textContent = "^";
            }

            // Insert elements into HTML
            expandButton.remove();
            nameAndButtonsRow.append(expandButton);
            treeItemValueDiv.classList.toggle('expanded');
            treeItemValue.classList.toggle('expanded');
            treeItem.classList.toggle('expanded');
            treeItem.append(treeItemValueDiv);
        });

        // TODO Add button to add new items to items that are isObject = true
    }
}