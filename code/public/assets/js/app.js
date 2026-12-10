/**
 * Shared App Logic for Whimsical Text Transformations
 * Handles UI, text-to-speech, sharing, and events.
 */

(function(window) {
    'use strict';

    var $ = window.jQuery;
    var Transformations = window.Transformations;

    /**
     * Initialize the transformation app
     * @param {Object} config - Configuration object
     * @param {string} config.transformationType - Key from Transformations.transformations
     */
    function initApp(config) {
        var transformationType = config.transformationType;
        var transformation = Transformations.transformations[transformationType];

        if (!transformation) {
            console.error('Unknown transformation:', transformationType);
            return;
        }

        var transformFn = transformation.fn;
        var transformName = transformation.name;
        var transformColor = transformation.color;

        // Set theme color
        document.documentElement.style.setProperty('--theme-color', transformColor);

        // Initialize state
        $('html').attr('name', '');

        // Determine view based on URL
        determineIntroduction('name', window.location.search, transformName);

        // Set copyright year
        var currentYear = new Date().getFullYear();
        $('.date').html(currentYear);

        // Track input changes
        $(window).keyup(function() {
            hasThisBeenTransformed();
        });

        // Home button opens the transformation picker
        var picker = createPicker(transformationType);
        $('#home').attr({ role: 'button', tabindex: '0', 'aria-haspopup': 'dialog' })
            .removeAttr('aria-hidden')
            .on('click', picker.open)
            .on('keydown', function(event) {
                if (event.keyCode === 13 || event.keyCode === 32) {
                    event.preventDefault();
                    event.stopPropagation();
                    picker.open();
                }
            });

        function determineIntroduction(name, url, transformName) {
            var param = Transformations.getQueryParam(name, url);
            if (param === null) {
                firstView(transformName);
            } else {
                sharedView(Transformations.decodeURLEncoding(param));
            }
        }

        function firstView(transformName) {
            hasThisBeenTransformed();
            $('textarea').typed({
                strings: ['Welcome to ' + transformName + '!', 'Enter your name here.', ''],
                typeSpeed: 0,
                callback: function() {
                    init();
                    setTimeout(function() {
                        document.getElementById('name').focus();
                    });
                }
            });
        }

        function sharedView(name) {
            $('#share').show();
            $('textarea').typed({
                strings: [name],
                typeSpeed: 0,
                callback: function() {
                    init();
                    setTimeout(function() {
                        document.getElementById('name').focus();
                    });
                }
            });
        }

        function hasThisBeenTransformed() {
            if ($('html').attr('name') === $('#name').val() || $('#name').val() === '') {
                $('#submit').addClass('disabled');
            } else {
                $('#submit').removeClass('disabled');
            }
        }

        function setCurrentName(name) {
            $('html').attr('name', name);
        }

        function init() {
            // Enter key triggers transform
            $(window).keydown(function(event) {
                if (event.keyCode === 13) {
                    if (picker.isOpen()) {
                        return; // Enter follows the focused card instead
                    }
                    event.preventDefault();
                    transform();
                }
            });

            // Submit button
            $('#submit').click(function() {
                if ($('#submit').hasClass('disabled')) {
                    $('#name').focus();
                    return;
                }
                transform();
            });

            // Share button
            $('#share').click(function() {
                swal({
                    title: 'Share Your ' + transformName + '!',
                    text: 'Create a link for: <strong>' + $('html').attr('name') + '</strong>',
                    type: 'input',
                    html: true,
                    inputValue: $(location).attr('href'),
                    showConfirmButton: true,
                    showCancelButton: true,
                    closeOnConfirm: false,
                    confirmButtonText: 'Copy',
                    cancelButtonText: 'Close',
                    confirmButtonColor: transformColor,
                    cancelButtonColor: '#4C4C4C',
                    allowOutsideClick: true
                }, function(isConfirm) {
                    if (document.queryCommandSupported('copy')) {
                        if (isConfirm) {
                            $('.sweet-alert input').select();
                            var copySuccess = true;
                            try {
                                document.execCommand('copy');
                            } catch (e) {
                                copySuccess = false;
                            }
                            swal({
                                title: copySuccess ? 'Successfully Copied!' : 'Unsupported Feature',
                                text: copySuccess ? 'Thank you for using ' + transformName + '!' : 'Not supported by your current browser',
                                type: copySuccess ? 'success' : 'error',
                                timer: 2000,
                                showConfirmButton: false,
                                allowOutsideClick: true
                            });
                        } else {
                            swal.close();
                        }
                    }
                });
            });

            // Reset button
            $('#reset').click(function() {
                $('#controls').css({ display: 'none' });
                $('html').attr('name', '');
                $('#share').hide();
                resetURL();
                $('#name').val('');
                $('#name').focus();
            });

            // Play button
            $('.play').click(function() {
                textToSpeak($('#name').val());
            });

            // Pause button
            $('.pause').click(function() {
                $('.play').show();
                $('.pause').hide();
                window.speechSynthesis.cancel();
            });
        }

        function transform() {
            var nameField = $('#name');
            var name = nameField.val();
            var transformed = transformFn(name);
            nameField.val(transformed);

            $('#controls').css({ display: 'inline' });

            createShareLink(name);
            setCurrentName(transformed);
            $('#share').show();

            textToSpeak(transformed);
        }

        function createShareLink(name) {
            if (history.pushState) {
                var newurl = window.location.protocol + '//' + window.location.host + window.location.pathname + '?name=' + encodeURIComponent(name);
                window.history.pushState({ path: newurl }, '', newurl);
            }
        }

        function resetURL() {
            if (history.pushState) {
                var newurl = window.location.protocol + '//' + window.location.host + window.location.pathname;
                window.history.pushState({ path: newurl }, '', newurl);
            }
        }

        function textToSpeak(text) {
            var play = $('.play');
            var pause = $('.pause');

            var msg = new SpeechSynthesisUtterance();
            var voices = window.speechSynthesis.getVoices();

            msg.voice = voices[4];
            msg.voiceURI = 'native';
            msg.volume = 1;
            msg.rate = 0.6;
            msg.pitch = 1;
            msg.text = text;
            msg.lang = 'en-US';

            msg.addEventListener('start', function() {
                play.hide();
                pause.show();
            });

            msg.addEventListener('end', function() {
                pause.hide();
                play.show();
            });

            window.speechSynthesis.speak(msg);
        }
    }

    /**
     * Build one picker card linking to a transformation's page.
     */
    function createPickerCard(key, transformation, isCurrent) {
        var card = $('<a class="transformation-card"></a>')
            .attr('href', Transformations.getTransformationPath(key));

        // jQuery 2 cannot set custom properties through .css()
        card[0].style.setProperty('--card-color', transformation.color);

        if (isCurrent) {
            card.attr('aria-current', 'page');
        }

        var example = $('<p class="example"></p>')
            .append($('<span></span>').text(transformation.example.input))
            .append(' <i class="fa fa-arrow-right" aria-hidden="true"></i> ')
            .append($('<span></span>').text(transformation.example.output));

        return card
            .append($('<h2></h2>').text(transformation.name))
            .append($('<p class="description"></p>').text(transformation.description))
            .append(example);
    }

    /**
     * Modal that lets the visitor pick a transformation.
     * @param {string} currentType - Key of the transformation on this page
     * @returns {{open: Function, close: Function, isOpen: Function}}
     */
    function createPicker(currentType) {
        var registry = Transformations.transformations;
        var grid = $('<div class="transformation-grid"></div>');

        Object.keys(registry).forEach(function(key) {
            grid.append(createPickerCard(key, registry[key], key === currentType));
        });

        var closeButton = $('<button type="button" class="picker-close" aria-label="Close">&times;</button>');
        var dialog = $('<div class="picker-dialog" role="dialog" aria-modal="true" aria-labelledby="picker-title"></div>')
            .append(closeButton)
            .append('<h1 id="picker-title">Pick a transformation</h1>')
            .append(grid);
        var overlay = $('<div id="picker" hidden></div>').append(dialog);

        $('body').append(overlay);

        function isOpen() {
            return !overlay.prop('hidden');
        }

        function open() {
            overlay.prop('hidden', false);
            var current = grid.find('[aria-current]');
            (current.length ? current : grid.find('a').first()).focus();
        }

        function close() {
            overlay.prop('hidden', true);
            $('#name').focus();
        }

        closeButton.on('click', close);
        overlay.on('click', function(event) {
            if (event.target === overlay[0]) {
                close();
            }
        });
        $(document).on('keydown', function(event) {
            if (event.keyCode === 27 && isOpen()) {
                close();
            }
        });

        return { open: open, close: close, isOpen: isOpen };
    }

    // Export
    window.WhimsicalApp = {
        init: initApp
    };

})(window);
