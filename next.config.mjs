export default {webpack(config){config.module.rules.push({test:/\.glsl$/,type:'asset/source'});return config;}};
