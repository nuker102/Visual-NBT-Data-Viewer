// Import packages
// @ts-expect-error - External CDN
import * as NBT from "https://cdn.jsdelivr.net/npm/nbtify@2.1.0/+esm";

let numbered_nbtTree = {}
// Get file from user
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const nbtTree = document.getElementById('nbt_tree');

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

    const file = e.dataTransfer.files[0];
    if (file) {
        handleFile(file);
        dropZone.classList.add('dropped');
        nbtTree.classList.remove('hidden');
        nbtTree.classList.add('shown');
    }
});
function handleFile(file) {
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
    let arrayBuffer;
    try {
        arrayBuffer = await readFile(file);
        console.log("File loaded");
    } catch (error) {
        console.error("Error reading file:", error);
    }
    let nbtData = await NBT.read(arrayBuffer);
    nbtData.data = Object.fromEntries(
        Object.entries(nbtData.data).sort(([a], [b]) => a.localeCompare(b))
    );
    console.log(nbtData.data)
    numbered_nbtTree = enumerate_nbtData(nbtData.data);
    console.log(numbered_nbtTree);
    await displayTree(nbtData.data);
    console.log("Populated tree");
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
function writeValueTo_nbtData(value, index) {
    nbtData[Object.keys(nbtData)[index]] = value;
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
            nbtTree.append(treeItem);
            treeItem.append(treeItemName);
        } else {
            treeItem.classList.add("sub_tree_item");
            parentItemValueDiv.append(treeItem);
            treeItem.append(treeItemName);
        }
        
        if (!isObject) {
            treeItemValue.type = "text";
            treeItemValue.classList.add('tree_item_value');
            treeItemValue.id = "tree_item_value-" + i;
            treeItemValue.value = getValueAtPath(nbtData, itemPath);
            treeItem.append(treeItemValue);
            // Write new value when enter is pressed
            treeItemValue.addEventListener('keydown', function (event) {
                if (event.key === "Enter") {
                    event.preventDefault();
                    writeValueTo_nbtData(treeItemValue.value, i);
                }
            });
        }

        // Wait until text is loaded and check for overflow and check and format objects
        await new Promise(resolve => requestAnimationFrame(resolve));
        await document.fonts.ready;
        if ((treeItemValue.scrollWidth > treeItemValue.clientWidth) || isObject){
            // Initialize elements
            const expandButton = document.createElement('button');
            const nameAndExpandButtonRow = document.createElement('div');
            const treeItemValueDiv = document.createElement('div');

            // Assign classes and ids and format
            expandButton.classList.add('expand_button');
            expandButton.textContent = "...";
            expandButton.style.fontWeight = "bold";

            nameAndExpandButtonRow.classList.add('name_and_expand_button_row');

            treeItemValueDiv.classList.add('tree_item_value_div');

            treeItem.classList.add('overflow')
            
            // Insert elements into HTML
            treeItemName.remove();
            nameAndExpandButtonRow.append(treeItemName);
            treeItem.append(nameAndExpandButtonRow);
            nameAndExpandButtonRow.append(expandButton);
            
            if (!isObject) {
                treeItem.append(treeItemValueDiv);
                treeItemValue.classList.add('overflown');
                treeItemValue.remove();
                treeItemValueDiv.append(treeItemValue);
            } else if (treeItem.classList.contains("sub_tree_item")) {
                treeItem.remove();
                parentItemValueDiv.append(treeItem);
                treeItem.append(treeItemValueDiv);
            } else {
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
                nameAndExpandButtonRow.append(expandButton);
                treeItemValueDiv.classList.toggle('expanded');
                treeItemValue.classList.toggle('expanded');
                treeItem.classList.toggle('expanded');
                treeItem.append(treeItemValueDiv);
            });
        }
    }
}