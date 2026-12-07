// page-derived strings (PAA answers, snippet text, URLs) are shown as text
const esc = s => String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

(function () {

    let searchKeyword = '';

    const logoPaths = [
        { fill: "#666360", d: "M53.28,10.18a6.4,6.4,0,0,0-1.82-.28,3.29,3.29,0,0,0-2.06.58,2,2,0,0,0,.13,3.21,11.51,11.51,0,0,0,2.54,1.25,11,11,0,0,1,2.08,1,4.2,4.2,0,0,1,1.41,1.43,4.43,4.43,0,0,1,.56,2.32A4.25,4.25,0,0,1,55.48,22a4.35,4.35,0,0,1-1.81,1.63,6,6,0,0,1-2.76.6,8.47,8.47,0,0,1-2.84-.48,9.29,9.29,0,0,1-2.4-1.2l.95-1.69a7.71,7.71,0,0,0,2,1.05,6.18,6.18,0,0,0,2.13.42,3.83,3.83,0,0,0,2.23-.66,2.21,2.21,0,0,0,1-1.95,2.13,2.13,0,0,0-.8-1.75,8.51,8.51,0,0,0-2.26-1.22,19.06,19.06,0,0,1-2.23-1,4.67,4.67,0,0,1-1.53-1.34,3.38,3.38,0,0,1-.64-2.12,3.85,3.85,0,0,1,1.31-3A5.19,5.19,0,0,1,51.15,8a9.31,9.31,0,0,1,4.77,1.27l-.81,1.65A9.25,9.25,0,0,0,53.28,10.18Z" },
        { fill: "#666360", d: "M70.11,8.09v2.05h-8.2V15h7.32V17H61.91v4.9h8.51V24H59.77V8.09Z" },
        { fill: "#666360", d: "M74.34,12a8.29,8.29,0,0,1,3-3,7.94,7.94,0,0,1,8.1,0,8.34,8.34,0,0,1,3,3,7.82,7.82,0,0,1,1.12,4,7.94,7.94,0,0,1-1.1,4.07,8.24,8.24,0,0,1-3,3,8.09,8.09,0,0,1-12.17-7A7.8,7.8,0,0,1,74.34,12Zm1.89,7.08a5.87,5.87,0,0,0,2.17,2.2,5.89,5.89,0,0,0,6,0,5.75,5.75,0,0,0,2.13-2.19,6.27,6.27,0,0,0,0-6.11,5.87,5.87,0,0,0-5.14-3,5.69,5.69,0,0,0-3,.83A5.88,5.88,0,0,0,76.22,13a6.22,6.22,0,0,0-.78,3.06A5.91,5.91,0,0,0,76.23,19.09Z" },
        { fill: "#666360", d: "M116,7.59V24h-2.11V13.7L108.06,22h0l-5.74-8V24h-2.07V7.59h0l7.83,11.09,8-11.09Z" },
        { fill: "#666360", d: "M120.41,10.8a1.23,1.23,0,0,1,.85-.33,1.21,1.21,0,0,1,.85.33,1.1,1.1,0,0,1,0,1.63,1.21,1.21,0,0,1-.85.33,1.23,1.23,0,0,1-.85-.33,1.06,1.06,0,0,1,0-1.63Zm1.82,4.09V24h-2V14.89Z" },
        { fill: "#666360", d: "M133.65,15.3a2.6,2.6,0,0,1,.86,2V24h-2.07V18a1.92,1.92,0,0,0-.46-1.21,1.72,1.72,0,0,0-1.26-.46,2.48,2.48,0,0,0-2,1,3.73,3.73,0,0,0-.79,2.46V24h-2.05V14.89h1.85l.13,1.76a3.62,3.62,0,0,1,1.45-1.55,4.42,4.42,0,0,1,2.23-.56A3,3,0,0,1,133.65,15.3Z" },
        { fill: "#666360", d: "M138.36,10.8a1.25,1.25,0,0,1,.85-.33,1.21,1.21,0,0,1,.85.33,1.1,1.1,0,0,1,0,1.63,1.21,1.21,0,0,1-.85.33,1.25,1.25,0,0,1-.85-.33,1.06,1.06,0,0,1,0-1.63Zm1.82,4.09V24h-2V14.89Z" },
        { fill: "#666360", d: "M143.69,16.91a4.55,4.55,0,0,1,1.81-1.75,5.22,5.22,0,0,1,2.6-.64,5.16,5.16,0,0,1,2.59.64,4.57,4.57,0,0,1,1.76,1.73,5.23,5.23,0,0,1,0,4.94,4.51,4.51,0,0,1-1.77,1.75,5.27,5.27,0,0,1-2.62.64,5.48,5.48,0,0,1-2.58-.6,4.53,4.53,0,0,1-1.79-1.71,4.93,4.93,0,0,1-.65-2.55A4.77,4.77,0,0,1,143.69,16.91ZM145.5,21a2.85,2.85,0,0,0,1.05,1.15,2.88,2.88,0,0,0,3.6-.49,3.15,3.15,0,0,0,.83-2.24,3.22,3.22,0,0,0-.83-2.26,2.87,2.87,0,0,0-3.61-.48,3,3,0,0,0-1,1.16,3.4,3.4,0,0,0,0,3.16Z" },
        { fill: "#666360", d: "M163.79,15.3a2.64,2.64,0,0,1,.86,2V24h-2.07V18a1.92,1.92,0,0,0-.46-1.21,1.72,1.72,0,0,0-1.26-.46,2.48,2.48,0,0,0-2,1,3.73,3.73,0,0,0-.79,2.46V24h-2V14.89h1.85l.13,1.76a3.56,3.56,0,0,1,1.45-1.55,4.42,4.42,0,0,1,2.23-.56A3,3,0,0,1,163.79,15.3Z" },
        { fill: "#df7b26", d: "M33.58,16.79A16.79,16.79,0,1,1,16.79,0,16.79,16.79,0,0,1,33.58,16.79" },
        { fill: "#fff", d: "M20.59,16.92h-.51a1.22,1.22,0,0,0-1.22,1.22v1.44a1.22,1.22,0,0,0,1.22,1.22h.51a1.22,1.22,0,0,0,1.23-1.22V18.14a1.22,1.22,0,0,0-1.23-1.22" },
        { fill: "#fff", d: "M13.49,16.92H13a1.22,1.22,0,0,0-1.22,1.22v1.44A1.22,1.22,0,0,0,13,20.8h.51a1.22,1.22,0,0,0,1.23-1.22V18.14a1.22,1.22,0,0,0-1.23-1.22" },
        { fill: "#fff", d: "M24.23,19.38A3.63,3.63,0,0,1,20.6,23H13a3.62,3.62,0,0,1-3.62-3.62V18.26A3.63,3.63,0,0,1,13,14.63H20.6a3.64,3.64,0,0,1,3.63,3.63ZM29,15.24h0a1.07,1.07,0,0,0-1,1,10.22,10.22,0,0,0-10.14-9h-.3V5.7a1.68,1.68,0,1,0-1.39,0V7.17H15.8a10.21,10.21,0,0,0-10.14,9,1.09,1.09,0,0,0-1-1h0a1.12,1.12,0,0,0-1,1.19v3a1.12,1.12,0,0,0,1,1.19h0a1.12,1.12,0,0,0,1-1.19s.05-.18.08,0a10.2,10.2,0,0,0,10,8.4h2a10.19,10.19,0,0,0,10-8.36c0-.19.09,0,.09,0a1.12,1.12,0,0,0,1,1.19h0a1.12,1.12,0,0,0,1-1.19v-3A1.12,1.12,0,0,0,29,15.24Z" },
    ];

    const deFlatData = (data, keyword) => {
        const keywordLevel = data.filter(row => row.parentQuestion.toLowerCase() === keyword.toLowerCase());

        return keywordLevel.map(row => {
            const children = deFlatData(data, row.question);

            return {
                ...row,
                name: row.question,
                children
            }
        });
    }

    const params = {
        selector: "main",
        chartWidth: window.innerWidth - 40,
        chartHeight: window.innerHeight - 40,
        visibleLevels: 3
    }

    const attrs = {
        selector: params.selector,
        width: params.chartWidth,
        height: params.chartHeight,
        visibleLevels: params.visibleLevels,

        nodePadding: 10,
        nodeHeight: 40,
        nodeWidth: 140,
        nodeStroke: "#ccc",
        nodeStrokeWidth: 1,

        fontSize: "9.5px",
        textColor: "#666360",

        duration: 750,
        zoomProportions: [0.5, 8],
        linkLineSize: 150,

        collapseCircleRadius: 8,
        collapseFill: "#f79038",
        collapseStrokeColor: "#df7b26",

        logoPath: 'img/logo.svg',
        imageFormat: 'png'
    }


    let root;

    const init = () => {
        Localize.init();
        chrome.runtime.sendMessage({
            cmd: 'get_paa_data'
        }, function (data) {
            let uniq = {};
            data.map(item => {
                if (uniq[item.question]) {
                    console.log(item, item.question);
                }
                uniq[item.question] = true;
            });

            if (!data || !data.length) {   // the worker restarted (or the tab was reloaded later): no data any more
        document.querySelector('main').textContent = 'The People Also Ask data of this tree is no longer available. Open the tree again from the Google results page.';
        return;
      }
      searchKeyword = data[0].parentQuestion;
            const groupedData = deFlatData(data, searchKeyword);

            const dataSource = {
                name: searchKeyword,
                children: groupedData
            };
            // START WITH THE HIERARCHY CREATION
            root = d3.hierarchy(dataSource);

            root.x0 = 0;
            root.y0 = 0;
            root.descendants().forEach((d, i) => {
                d.id = i;
                d._children = d.children;

                // initially hide the children from level 2 and up
                if (d.depth >= attrs.visibleLevels) d.children = null;
            });
            update(root);
        });
    };

    // handles the zoom behavior
    const zoomed = (event) => g.attr("transform", event.transform);

    const zoom = d3.zoom()
        .scaleExtent(attrs.zoomProportions)
        .on("zoom", zoomed);

    const svg = d3
        .select(attrs.selector)
        .append("svg")
        .attr("width", attrs.width)
        .attr("height", attrs.height)
        .attr("cursor", "grab")
        .call(zoom);

    const logo = svg
        .append("g")
        .attr("class", "logo")
        .attr('transform', "translate(" + attrs.nodePadding + ", " + attrs.nodePadding + ")")
        .attr('height', 40);

    logo
        .selectAll("path")
        .data(logoPaths)
        .enter()
        .append("path")
        .attr("fill", (d) => d.fill)
        .attr("d", (d) => d.d);

    const g = svg
        .append("g")
        .attr("transform", "translate(" + attrs.width / 2 + ", " + attrs.nodePadding * 2 + ")");

    const tree = d3
        .tree()
        .nodeSize([attrs.nodeWidth, attrs.nodeHeight])
        .separation((a, b) => 1.25);

    const tooltip = d3
        .select("body")
        .append("div")
        .attr("class", "tooltip")
        .style("opacity", "0")
        .on("mouseover", () => isTooltipHidden = false)
        .on("mouseout", () => {
            isTooltipHidden = true;
            hideTooltip();
        });

    let isTooltipHidden = true;

    /**** Saving a PNG image to file **********************/
    d3
        .select('#save')
        .on('click', async () => {
            // normalize the g node to a normal scale factor
            g.attr("transform", "scale(1)");

            const svgNode = svg.node();
            const bbox = svgNode.getBBox();
            const width = bbox.width;
            const roundedWidth = Math.ceil(width / 100) * 100 + 100;

            const gattrs = {
                width: roundedWidth + 100,
                height: bbox.height + 50,
                top: 50
            };

            // reposition SVG
            g.attr("transform", "translate(" + roundedWidth / 2 + ", 20)");

            const svgString = getSVGString(svgNode, gattrs);

            try {
                const { blob, filesize } = await svgString2Image(svgString, gattrs.width, gattrs.height, attrs.imageFormat);
                saveAs(blob, `${searchKeyword}.${attrs.imageFormat}`);
                console.log('File size: ', filesize);
            } catch (error) {
                console.error('Error saving image:', error);
            }
        });

    d3
        .select('#open-nodes')
        .on('click', () => {
            expand(root);
            update(root);
        });

    const getSVGString = (svgNode, attrs) => {
        const clone = svgNode.cloneNode(true);

        clone.setAttribute('xlink', 'http://www.w3.org/1999/xlink');
        clone.setAttribute('width', attrs.width);
        clone.setAttribute('height', attrs.height);
        clone.setAttribute('viewBox', `0 0 ${attrs.width} ${attrs.height}`);

        const whiteRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        whiteRect.setAttribute("width", "100%");
        whiteRect.setAttribute("height", "100%");
        whiteRect.setAttribute("fill", "white");
        clone.insertBefore(whiteRect, clone.firstChild);

        const serializer = new XMLSerializer();
        let svgString = serializer.serializeToString(clone);
        svgString = svgString.replace(/(\w+)?:?xlink=/g, 'xmlns:xlink=');
        svgString = svgString.replace(/NS\d+:href/g, 'xlink:href');

        return svgString;
    }

    const svgString2Image = (svgString, width, height, format) => {
        return new Promise((resolve, reject) => {
            format = format || 'png';

            // Convert SVG string to data URL
            const imgsrc = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            canvas.width = width * 3;
            canvas.height = height * 3;

            context.scale(3, 3);

            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, canvas.width, canvas.height);

            const image = new Image();
            image.onload = function () {
                context.clearRect(0, 0, width, height);
                context.drawImage(image, 0, 0, width, height);

                canvas.toBlob(function (blob) {
                    if (blob) {
                        const filesize = Math.round(blob.size / 1024) + ' KB';
                        resolve({ blob, filesize });
                    } else {
                        reject(new Error('Failed to create blob.'));
                    }
                });
            };
            image.onerror = function () {
                reject(new Error('Failed to load image.'));
            };
            image.src = imgsrc;
        });
    }
    /**** end saving image ******************************/

    function update(source) {
        // All the tree nodes
        const nodes = root.descendants().reverse();

        // All links
        const links = root.links();

        // Compute the new tree layout
        tree(root);

        // Normalize for fixed-depth
        root.eachBefore(d => {
            d.y = d.depth * attrs.linkLineSize;
        });

        // CREATE THE NODES & PATHS
        const node = createNode(source, nodes);
        const link = createLink(source, links);

        // TRANSITION TO THE FINAL POSITION
        transitionNode(source, node);
        transitionLink(source, link);

        exit(source, node, link);

        // Store the old positions for transition.
        root.eachBefore(d => {
            d.x0 = d.x;
            d.y0 = d.y;
        });
    }

    function expand(node) {
        if (node.children) {
            node.children.forEach(expand);
        }

        if (node._children) {
            node.children = node._children;
            node.children.forEach(expand);
            node._children = null;
        }

        if (node.children) {
            d3
                .select("*[data-id='" + node.id + "']")
                .select("line.vertical")
                .attr("stroke-width", () => 0);
        }
    }

    // Creates a curved (diagonal) path from parent to the child nodes
    const diagonal = (s, d) => `M ${s.x} ${s.y} C ${s.x},${(s.y + d.y) / 2}, ${d.x},${(s.y + d.y) / 2}, ${d.x} ${d.y}`;

    // Toggle children on click
    const click = (event, node) => {
        d3
            .select(event.currentTarget)
            .select("line.vertical")
            .attr("stroke-width", (d) => d.children ? 2 : 0);

        if (node.children) {
            node._children = node.children;
            node.children = null;
        } else {
            node.children = node._children;
            node._children = null;
        }

        update(node);
    }

    const hideTooltip = () => {
        setTimeout(() => {
            if (isTooltipHidden) {
                tooltip
                    .transition()
                    .duration(attrs.duration)
                    .style("opacity", 0)
                    .style("left", "0")
                    .style("top", "0");
            }
        }, 200);
    }

    // wraps the text inside the node
    const wrap = (text, width) => {
        text.each(function () {
            const text = d3.select(this);
            const theString = text.text();

            const isHttp = theString.startsWith('http');
            const splitter = isHttp ? "/" : /\s+/;

            const words = theString.split(splitter).reverse();
            const lineHeight = 1.1;
            const x = text.attr("x");
            const dy = parseFloat(text.attr("dy")) || 0;

            let word,
                line = [],
                lineNumber = 0,
                y = text.attr("y"),
                tspan = text
                    .text(null)
                    .append("tspan")
                    .attr("x", x)
                    .attr("y", y)
                    .attr("dy", dy + "em");

            while (word = words.pop()) {
                line.push(word);
                tspan.text(line.join(isHttp ? "" : " "));

                if (tspan.node().getComputedTextLength() > width) {
                    line.pop();
                    tspan.text(line.join(isHttp ? "" : " "));
                    line = [word];
                    tspan = text
                        .append("tspan")
                        .attr("x", x)
                        .attr("y", y)
                        .attr("dy", ++lineNumber * lineHeight + dy + "em")
                        .text(word);
                }
            }
        });
    }

    // graph functions
    const createLink = (source, links) => {
        const link = g
            .selectAll('path.link')
            .data(links, (d) => d.target.id);

        const linkEnter = link
            .enter()
            .insert("path", "g")
            .attr("class", "link")
            .attr("fill", "none")
            .attr("stroke", attrs.nodeStroke)
            .attr("stroke-width", attrs.nodeStrokeWidth)
            .attr("x", attrs.nodeWidth / 2)
            .attr("y", attrs.nodeHeight / 2)
            .attr('d', function (d) {
                // Move the path to the source (parent) position, this is the starting point of the transition
                const o = {
                    y: source.y0,
                    x: source.x0
                }

                return diagonal(o, o);
            });

        return {
            link,
            linkUpdate: linkEnter.merge(link)
        };
    }

    const createNode = (source, nodes) => {
        // Enter any new links at the parent's previous position.
        const node = g
            .selectAll('g.node')
            .data(nodes, (d) => d.id);

        // Enter any new nodes at the parent's previous position
        const nodeEnter = node
            .enter()
            .append('g')
            .attr('class', 'node')
            .attr("cursor", "auto")
            .attr('fill', "#fff")
            .attr("transform", (d) => "translate(" + (source.x0 - (attrs.nodeWidth / 2)) + "," + source.y0 + ")");

        const nodeGroup = appendNodeGroup(nodeEnter);
        appendText(nodeGroup);
        appendCollapsible(nodeEnter);

        return {
            node,
            nodeUpdate: nodeEnter.merge(node)
        }
    }

    const appendCollapsible = (nodeEnter) => {
        // Adding collapsible elements
        const collapsibleGroup = nodeEnter
            .append('g')
            .attr('data-id', (d) => d.id)
            .attr("transform", "translate(" + attrs.nodeWidth / 2 + ",0)")
            .style("cursor", d => d.children || d._children ? "pointer" : "auto")
            .on("click", click);

        collapsibleGroup
            .append("circle")
            .attr('class', 'node-collapse')
            .attr("r", function (d) {
                if (d.children || d._children) return attrs.collapseCircleRadius;
                return 0;
            })
            .attr("fill", () => attrs.collapseFill)
            .attr("stroke", () => attrs.collapseStrokeColor)
            .attr('stroke-width', () => attrs.nodeStrokeWidth * 2)
            .attr("height", attrs.collapseCircleRadius);

        collapsibleGroup
            .append("line")
            .attr('class', "horizontal")
            .attr('x1', -3)
            .attr('y1', 0)
            .attr('x2', 3)
            .attr('y2', 0)
            .attr('stroke', "#fff")
            .attr("stroke-width", (d) => d.children ? 2 : d._children ? 2 : 0)
            .attr('stroke-linecap', "round");

        collapsibleGroup
            .append("line")
            .attr('class', "vertical")
            .attr('x1', 0)
            .attr('y1', -3)
            .attr('x2', 0)
            .attr('y2', 3)
            .attr('stroke', "#fff")
            .attr("stroke-width", (d) => d.children ? 0 : d._children ? 2 : 0)
            .attr('stroke-linecap', "round");
    }

    const appendNodeGroup = (nodeEnter) => {
        // Add Rect for the nodes
        const nodeGroup = nodeEnter
            .append("g")
            .attr("class", "node-group")
            .attr("data-node-group-id", (d) => d.id)
            .attr("transform", (d) => "translate(" + 0 + "," + 0 + ")")
            .on("mouseover", function(event) {
                const data = d3.select(this).datum();
                if (!data.data.Text) return;

                tooltip
                    .transition()
                    .duration(200)
                    .style("opacity", 1);

                tooltip
                    .html(`
                      <h3>${esc(data.data['PAA Title'])}</h3>
                      <p>${esc(data.data.Text)}</p>
                      <a href="${esc(data.data.URL)}" target="_blank">${esc(data.data['URL Title'])}</a>
                  `)
                    .style("left", (event.pageX) + "px")
                    .style("top", (event.pageY + 5) + "px");
            })
            .on("mouseout", (event) => {
                hideTooltip();
            });

        nodeGroup
            .append("rect")
            .attr("width", attrs.nodeWidth)
            .attr("height", attrs.nodeHeight)
            .attr("fill", d => d._children || d.children ? "#fff" : "#fafafa");

        return nodeGroup;
    }

    const appendText = (nodeGroup) => {
        // Add labels for the nodes
        nodeGroup
            .append('text')
            .attr("font-size", attrs.fontSize)
            .attr("x", d => !d.depth ? attrs.nodeWidth / 2 : attrs.nodePadding)
            .attr("y", attrs.nodePadding + attrs.collapseCircleRadius)
            .attr("text-anchor", d => !d.depth ? "middle" : "start")
            .attr("fill", attrs.textColor)
            .text((d) => d.data.name.replace(/^\d+\. /, ''))
            .call(wrap, attrs.nodeWidth - (attrs.nodePadding * 2));

        nodeGroup.each(function (d) {
            const textHeight = this.querySelector('text').getBBox().height;
            d3.select(this).select('rect')
                .attr('height', textHeight + 2 * attrs.nodePadding);
        });
    }

    const transitionNode = (source, node) => {
        // Transition to the proper position for the node
        node.nodeUpdate
            .transition()
            .duration(attrs.duration)
            .attr("transform", (d) => "translate(" + (d.x - (attrs.nodeWidth / 2)) + "," + d.y + ")");

        // Update the node attributes and style
        node.nodeUpdate
            .select("rect")
            .attr('rx', 4)
            .attr('ry', 4)
            .attr("stroke", (d) => attrs.nodeStroke)
            .attr('stroke-width', (d) => attrs.nodeStrokeWidth);
    }

    const transitionLink = (source, link) => {
        // Transition back to the parent element position
        link.linkUpdate
            .transition()
            .duration(attrs.duration)
            .attr('d', function (d) {
                return diagonal(d.target, d.source)
            });
    }

    const exit = (source, node, link) => {
        // Remove any exiting nodes
        node.node
            .exit()
            .transition()
            .duration(attrs.duration)
            .attr("transform", function (d) {
                // On exiting move the node to the parent position
                return "translate(" + (source.x - (attrs.nodeWidth / 2)) + "," + source.y + ")";
            })
            .remove();

        // Remove any exiting links
        link.link
            .exit()
            .transition()
            .duration(attrs.duration)
            .attr('d', function (d) {
                const o = {
                    x: source.x,
                    y: source.y
                }

                return diagonal(o, o)
            })
            .remove();
    }

    return {
        init: init
    };

})().init();
